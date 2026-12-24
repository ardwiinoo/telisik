import assert from "node:assert/strict";
import { test } from "node:test";
import { checkEmailAuth, checkSpf, judge, readDmarc, type Ask } from "./check";

type Zone = Record<string, string[] | "failed" | "missing">;
/** Answers from "TXT name" and "MX name". Everything else exists without records. */
const dns = (zone: Zone): Ask => async (name, type) => {
  const found = zone[`${type} ${name}`] ?? [];
  if (found === "failed") return { failure: "error" };
  return { records: found === "missing" ? [] : found.map((value) => ({ value, ttl: 60 })), missing: found === "missing", validated: false };
};
const spf = (records: string[], zone: Zone = {}) => checkSpf(records, dns(zone));
async function check(zone: Zone, domain = "example.com") {
  const result = await checkEmailAuth(domain, dns(zone));
  assert.ok(result.status === "checked");
  return result;
}

test("concludes from the DMARC policy", async () => {
  const verdict = async (record: string) => (await check({ "TXT _dmarc.example.com": [record] })).verdict;
  assert.equal(await verdict("v=DMARC1; p=reject"), "rejected");
  assert.equal(await verdict("v=DMARC1;p=Quarantine;rua=mailto:a@b.c"), "marked");
  assert.equal(await verdict("v=DMARC1; p=none"), "open");
  assert.equal(await verdict("v=DMARC1; p=reject; pct=20"), "partly");
  assert.equal(await verdict("v=DMARC1; rua=mailto:a@b.c"), "open");
  assert.equal((await check({})).verdict, "open");
  assert.equal((await check({ "TXT _dmarc.example.com": "failed" })).verdict, "unknown");
});

test("reads report addresses and refuses several records", () => {
  assert.deepEqual(readDmarc(["v=DMARC1; p=reject; rua=mailto:a@x.y, mailto:b@x.y"]).reportsTo, ["a@x.y", "b@x.y"]);
  const several = readDmarc(["v=DMARC1; p=reject", "v=DMARC1; p=none"]);
  assert.equal(several.status, "several");
  assert.equal(judge(several), "open");
  assert.equal(readDmarc(["some other text"]).status, "missing");
});

test("inherits the policy of the registered domain", async () => {
  const zone: Zone = { "TXT _dmarc.example.com": ["v=DMARC1; p=none; sp=reject"] };
  const inherited = await check(zone, "mail.example.com");
  assert.equal(inherited.dmarc.policy, "reject");
  assert.equal(inherited.dmarc.inheritedFrom, "example.com");
  const own = await check({ ...zone, "TXT _dmarc.mail.example.com": ["v=DMARC1; p=quarantine"] }, "mail.example.com");
  assert.equal(own.dmarc.policy, "quarantine");
  assert.equal(own.dmarc.inheritedFrom, undefined);
  const unknown = await check({ "TXT _dmarc.example.com": "failed" }, "mail.example.com");
  assert.equal(unknown.verdict, "unknown");
});

test("points out SPF mistakes", async () => {
  assert.equal((await spf([])).status, "missing");
  assert.equal((await spf(["v=spf1 -all", "v=spf1 ~all"])).status, "several");
  assert.equal((await spf(["v=spf10 -all"])).status, "missing");
  assert.match((await spf(["v=spf1 +all"])).problems[0], /any server/);
  assert.match((await spf(["v=spf1 all"])).problems[0], /any server/);
  assert.match((await spf(["v=spf1 ?all"])).problems[0], /says nothing/);
  assert.match((await spf(["v=spf1 mx"])).problems[0], /End it with/);
  assert.deepEqual((await spf(["v=spf1 ip4:192.0.2.1 -all"])).problems, []);
});

test("follows a redirect for the final rule", async () => {
  const result = await spf(["v=spf1 redirect=_spf.example.net"], { "TXT _spf.example.net": ["v=spf1 ip4:192.0.2.1 ~all"] });
  assert.equal(result.all, "~");
  assert.equal(result.lookups, 1);
  assert.deepEqual(result.problems, []);
});

test("counts lookups through includes", async () => {
  const zone: Zone = {
    "TXT a.test": ["v=spf1 include:b.test a mx exists:%{i}.x.test -all"],
    "TXT b.test": ["v=spf1 a:one.test a:two.test a:three.test/24 a:four.test a:five.test a:six.test -all"],
  };
  const over = await spf(["v=spf1 include:a.test mx ~all"], zone);
  assert.equal(over.lookups, 12);
  assert.match(over.problems[0], /needs 12 DNS lookups/);
  assert.equal((await spf(["v=spf1 a mx ip4:192.0.2.0/24 ~all"])).lookups, 2);
});

test("does not guess a count, and survives loops", async () => {
  assert.equal((await spf(["v=spf1 include:down.test -all"], { "TXT down.test": "failed" })).lookups, null);
  assert.equal((await spf(["v=spf1 include:%{d}.x.test -all"])).lookups, null);
  const loop = await spf(["v=spf1 include:a.test -all"], { "TXT a.test": ["v=spf1 include:a.test -all"] });
  assert.equal(loop.lookups, 2);
});

test("reads mail servers", async () => {
  assert.deepEqual((await check({ "MX example.com": ["20 b.test.", "5 a.test."] })).mail.servers, ["5 a.test.", "20 b.test."]);
  assert.equal((await check({ "MX example.com": ["0 ."] })).mail.status, "refuses");
  assert.equal((await check({ "MX example.com": "failed" })).mail.status, "failed");
});

test("separates missing domains from DNS failures", async () => {
  assert.equal((await checkEmailAuth("nope.example", dns({ "TXT nope.example": "missing" }))).status, "not_found");
  const down = { "TXT example.com": "failed", "MX example.com": "failed", "TXT _dmarc.example.com": "failed" } as const;
  await assert.rejects(checkEmailAuth("example.com", dns(down)), { code: "upstream_error" });
  assert.equal((await check({ "TXT example.com": "failed" })).spf.status, "failed");
});

test("test mode counts as one level less", () => {
  const reject = readDmarc(["v=DMARC1; p=reject; t=y; rua=mailto:a@example.com"]);
  assert.deepEqual([reject.policy, judge(reject)], ["quarantine", "marked"]);
  assert.match(reject.problems.join(), /quarantine instead of reject/);
  assert.equal(judge(readDmarc(["v=DMARC1; p=quarantine; t=y"])), "open");
  assert.equal(readDmarc(["v=DMARC1; p=reject; t=n"]).policy, "reject");
});
