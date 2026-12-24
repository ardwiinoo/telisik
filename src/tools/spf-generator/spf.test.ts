import assert from "node:assert/strict";
import { test } from "node:test";
import { addressTerm, buildSpf, spfRemarks, type SpfForm } from "./spf";

const build = (form: Partial<SpfForm>) => buildSpf({ includes: [], website: false, mailServers: false, addresses: "", others: "", rest: "soft", ...form });

test("puts everything in the usual order", () => {
  assert.equal(build({ includes: ["_spf.google.com"], addresses: "203.0.113.5" }).record, "v=spf1 ip4:203.0.113.5 include:_spf.google.com ~all");
  assert.equal(build({ includes: ["sendgrid.net"], website: true, mailServers: true, others: "sendgrid.net, include:spf.example.com", rest: "fail" }).record, "v=spf1 a mx include:sendgrid.net include:spf.example.com -all");
});

test("a domain without senders refuses everything", () => assert.equal(build({}).record, "v=spf1 -all"));

test("reads addresses and ranges", () => {
  assert.equal(addressTerm("203.0.113.0/24"), "ip4:203.0.113.0/24");
  assert.equal(addressTerm("ip6:2001:DB8::/32"), "ip6:2001:db8::/32");
  for (const wrong of ["203.0.113", "203.0.113.0/33", "203.0.113.0/0", "203.0.113.0/24/1", "2001:db8::/129", "mail.example.com"]) assert.equal(addressTerm(wrong), null, wrong);
});

test("names what is wrong instead of using it", () => {
  const result = build({ addresses: "203.0.113.5 999.1.1.1", others: "not_a_domain" });
  assert.deepEqual([result.record, result.wrongAddresses, result.wrongDomains], ["v=spf1 ip4:203.0.113.5 ~all", ["999.1.1.1"], ["not_a_domain"]]);
});

test("warns about the limits", () => {
  const many = build({ others: Array.from({ length: 11 }, (_, index) => `spf${index}.a-long-example-name.com`).join(" ") });
  assert.equal(many.lookups, 11);
  const [lookups, length] = spfRemarks(many);
  assert.match(lookups, /at least 11/);
  assert.match(length, /has to split/);
  assert.deepEqual(spfRemarks(build({ addresses: "203.0.113.5" })), []);
});
