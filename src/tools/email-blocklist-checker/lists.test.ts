import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { fakeDns } from "@/tools/dns-lookup/fake-dns";
import { checkBlocklists, forgetTests, LISTS } from "./lists";

type Zone = Parameters<typeof fakeDns>[0];
const working: Zone = Object.fromEntries(LISTS.map(({ zone }) => [`A 2.0.0.127.${zone}`, ["127.0.0.2"]]));
const check = (zone: Zone = {}) => checkBlocklists("192.0.2.9", fakeDns({ ...working, ...zone }));
const names = (report: Awaited<ReturnType<typeof check>>, index: number) => report.lists![index].items.map(({ value }) => value);
beforeEach(forgetTests);

test("names the lists that have the address, with their reason", async () => {
  const report = await check({ "A 9.2.0.192.bl.spamcop.net": ["127.0.0.2"], "TXT 9.2.0.192.bl.spamcop.net": ['"Blocked"'] });
  assert.equal(report.notice.title, "On 1 of 10 lists");
  assert.deepEqual(names(report, 0), ["SpamCop"]);
  assert.match(report.lists![0].items[0].note!, /^Blocked More at/);
  assert.equal(report.notice.level, "caution");
  const clean = await check();
  assert.deepEqual([clean.notice.level, clean.notice.title], ["safe", "On none of 10 lists"]);
  assert.equal((await check({ "A 9.2.0.192.bl.spamcop.net": ["127.0.0.2"], "A 9.2.0.192.psbl.surriel.com": ["127.0.0.2"] })).notice.level, "danger");
});

test("a list that is gone, refuses or fails does not count as clean", async () => {
  const report = await check({
    "A 2.0.0.127.bl.spamcop.net": "missing",
    "A 9.2.0.192.psbl.surriel.com": ["127.255.255.254"],
    "A 9.2.0.192.bl.mailspike.net": "failed",
    "A 9.2.0.192.truncate.gbudb.net": ["203.0.113.7"],
  });
  assert.equal(report.notice.title, "On none of 6 lists");
  assert.equal(report.notice.level, "caution");
  assert.match(report.notice.reasons![0], /^4 lists did not answer: SpamCop, PSBL/);
  assert.deepEqual(names(report, 2), ["SpamCop", "PSBL", "Mailspike", "GBUdb Truncate"]);
});

test("says so when nothing answers", async () => {
  await assert.rejects(checkBlocklists("192.0.2.9", fakeDns({})), { code: "upstream_error" });
});
