import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeDns } from "@/tools/dns-lookup/fake-dns";
import { explainMx } from "./explain";

async function mx(answer: string[]) {
  const report = await explainMx("example.com", fakeDns({ "MX example.com": answer }));
  assert.ok(report.status === "found");
  return report;
}

test("sorts by priority and names the provider", async () => {
  const report = await mx(["20 ALT1.ASPMX.L.GOOGLE.com.", "5 aspmx.l.google.com."]);
  assert.deepEqual(report.records.map(({ value }) => value), ["5 aspmx.l.google.com.", "20 ALT1.ASPMX.L.GOOGLE.com."]);
  assert.equal(report.notice.title, "Mail goes to Google Workspace or Gmail");
});

test("does not guess a provider from a similar name", async () => {
  const report = await mx(["10 mail.notgoogle.com."]);
  assert.equal(report.records[0].meaning, undefined);
  assert.equal(report.notice.title, "Mail goes to mail.notgoogle.com");
});

test("tells a refusal from a missing record", async () => {
  assert.equal((await mx(["0 ."])).notice.title, "This domain takes no mail");
  assert.equal((await mx([])).notice.title, "No mail servers");
  assert.equal((await explainMx("nope.example", fakeDns({ "MX nope.example": "missing" }))).status, "not_found");
});

test("points out mistakes", async () => {
  assert.match((await mx(["10 192.0.2.1."])).remarks.join(), /must hold a name/);
  assert.match((await mx(["0 .", "10 mail.example.com."])).remarks.join(), /That is a mistake/);
});
