import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeDns } from "@/tools/dns-lookup/fake-dns";
import { lookupReverse, reverseName } from "./reverse";

const V6 = "8.8.8.8.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.6.8.4.0.6.8.4.1.0.0.2.ip6.arpa";

test("writes the reverse name", () => {
  assert.equal(reverseName("8.8.4.1"), "1.4.8.8.in-addr.arpa");
  assert.equal(reverseName("2001:4860:4860::8888"), V6);
  assert.equal(reverseName("2001:db8:1:2:3:4:5:6").split(".").length, 34);
});

test("confirms names that point back", async () => {
  const { names } = await lookupReverse("8.8.8.8", fakeDns({ "PTR 8.8.8.8.in-addr.arpa": ["dns.google."], "A dns.google": ["8.8.4.4", "8.8.8.8"] }));
  assert.deepEqual(names, [{ name: "dns.google", ttl: 300, confirmed: true }]);
  const v6 = await lookupReverse("2001:4860:4860::8888", fakeDns({ [`PTR ${V6}`]: ["dns.google."], "AAAA dns.google": ["2001:4860:4860:0:0:0:0:8888"] }));
  assert.equal(v6.names[0].confirmed, true);
});

test("does not trust a name that points elsewhere, and says when it could not check", async () => {
  const zone = { "PTR 1.2.0.192.in-addr.arpa": ["bank.example.", "down.example."], "A bank.example": ["192.0.2.9"], "A down.example": "failed" as const };
  const { names } = await lookupReverse("192.0.2.1", fakeDns(zone));
  assert.deepEqual(names.map(({ confirmed }) => confirmed), [false, null]);
});

test("an address without a name is not an error", async () => {
  assert.deepEqual((await lookupReverse("192.0.2.1", fakeDns({ "PTR 1.2.0.192.in-addr.arpa": "missing" }))).names, []);
});
