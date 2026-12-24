import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeDns } from "@/tools/dns-lookup/fake-dns";
import { explainTxt, purposeOf } from "./explain";

test("names the purpose of known records", () => {
  assert.match(purposeOf("v=spf1 -all")!, /^SPF/);
  assert.match(purposeOf("MS=ms44452932")!, /Microsoft 365/);
  assert.match(purposeOf("google-site-verification=abc")!, /to Google that/);
  assert.match(purposeOf("anthropic-domain-verification-4az7qn=x")!, /to Anthropic that/);
  assert.match(purposeOf("_globalsign-domain-verification=x")!, /to GlobalSign that/);
});

test("does not guess", () => {
  for (const value of ["9b612aec551149c1b68a2cdc5c98c308", "v=spf10 x", "hello world", ""]) assert.equal(purposeOf(value), undefined);
});

test("puts known records first and warns about two SPF records", async () => {
  const report = await explainTxt("example.com", fakeDns({ "TXT example.com": ['"abc123"', '"v=spf1 -all"', '"v=spf1 " "~all"'] }));
  assert.ok(report.status === "found");
  assert.deepEqual(report.records.map(({ value }) => value), ["v=spf1 -all", "v=spf1 ~all", "abc123"]);
  assert.match(report.remarks.join(), /more than one SPF/);
  assert.equal(report.notice.text, "The purpose of 1 of them is not known.");
});
