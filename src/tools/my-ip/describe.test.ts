import assert from "node:assert/strict";
import { test } from "node:test";
import { describeVisitor } from "./describe";

test("shows the address with ways to go on", () => {
  const report = describeVisitor("2606:4700::1");
  assert.deepEqual(report.rows, [{ label: "Address", value: "2606:4700::1" }, { label: "Version", value: "IPv6" }]);
  assert.equal(report.links![0].href, "/tools/asn-lookup#q=2606%3A4700%3A%3A1");
});

test("offers no lookups for a private address, and says when there is none", () => {
  assert.deepEqual(describeVisitor("192.168.1.2").links, []);
  assert.throws(() => describeVisitor(null), { code: "no_address" });
});
