import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeDns } from "@/tools/dns-lookup/fake-dns";
import { explainCaa, parseCaa } from "./explain";

async function caa(domain: string, zone: Parameters<typeof fakeDns>[0]) {
  const report = await explainCaa(domain, fakeDns(zone));
  assert.ok(report.status === "found");
  return report;
}

test("reads records", () => {
  assert.deepEqual(parseCaa('0 issue "letsencrypt.org; validationmethods=dns-01"'), { critical: false, tag: "issue", value: "letsencrypt.org; validationmethods=dns-01" });
  assert.equal(parseCaa("nonsense"), null);
});

test("names who may make certificates", async () => {
  const report = await caa("example.com", { "CAA example.com": ['0 issue "letsencrypt.org; validationmethods=dns-01"', '0 iodef "mailto:a@example.com"'] });
  assert.equal(report.notice.title, "Only letsencrypt.org may make certificates");
  assert.match(report.remarks.join(), /wildcard/);
});

test("inherits the rules of the parent", async () => {
  const report = await caa("a.b.example.com", { "CAA example.com": ['0 issue ";"'] });
  assert.equal(report.notice.title, "Nobody may make certificates for this domain");
  assert.match(report.remarks[0], /come from example\.com/);
});

test("no record anywhere means no limit", async () => {
  assert.match((await caa("example.com", {})).notice.title, /^Any/);
  assert.equal((await caa("example.com", { "CAA example.com": ['0 iodef "mailto:a@example.com"'] })).notice.title, "Ordinary certificates are not limited");
});

test("a failed lookup is not an answer", async () => {
  await assert.rejects(explainCaa("www.example.com", fakeDns({ "CAA example.com": "failed" })), { code: "upstream_error" });
});
