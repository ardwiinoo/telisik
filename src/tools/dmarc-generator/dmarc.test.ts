import assert from "node:assert/strict";
import { test } from "node:test";
import { judge, readDmarc } from "@/tools/email-auth-checker/check";
import { buildDmarc, type DmarcForm } from "./dmarc";

const build = (form: Partial<DmarcForm>) => buildDmarc({ domain: "example.com", policy: "reject", isTest: false, subdomains: "same", reports: "", strictDkim: false, strictSpf: false, ...form });

test("leaves out what equals the default", () => {
  assert.deepEqual([build({}).name, build({}).record], ["_dmarc.example.com", "v=DMARC1; p=reject"]);
  assert.equal(build({ subdomains: "reject" }).record, "v=DMARC1; p=reject");
  assert.equal(build({ domain: "" }).name, "_dmarc");
});

test("writes every setting, and the checker reads it back", () => {
  const { record } = build({ isTest: true, subdomains: "none", strictDkim: true, strictSpf: true, reports: "mailto:a@example.com, b@mail.example.com a@example.com" });
  assert.equal(record, "v=DMARC1; p=reject; sp=none; t=y; adkim=s; aspf=s; rua=mailto:a@example.com,mailto:b@mail.example.com");
  const read = readDmarc([record]);
  assert.deepEqual([read.reportsTo, judge(read)], [["a@example.com", "b@mail.example.com"], "marked"]);
});

test("test mode needs a policy to test", () => {
  assert.equal(build({ policy: "none", isTest: true }).record, "v=DMARC1; p=none");
  assert.match(build({ isTest: true }).remarks.join(), /treat reject as quarantine/);
});

test("nothing typed can add a setting", () => {
  const { record, wrongAddresses } = build({ reports: "a@example.com;p=none x@y a!b@example.com" });
  assert.equal(record, "v=DMARC1; p=reject; rua=mailto:a@example.com");
  assert.deepEqual(wrongAddresses, ["p=none", "x@y", "a!b@example.com"]);
});

test("reports to another domain need its permission", () => {
  assert.deepEqual(build({ reports: "x@reports.example.net me@example.com" }).permissions, [{ name: "example.com._report._dmarc.reports.example.net", value: "v=DMARC1;" }]);
  assert.deepEqual(build({ domain: "mail.example.com", reports: "me@example.com" }).permissions, []);
});
