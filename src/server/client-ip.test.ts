import assert from "node:assert/strict";
import { test } from "node:test";
import { clientIp, hashIp, visitorIp } from "./client-ip";

const ip = (value?: string) =>
  clientIp(new Headers(value === undefined ? {} : { "x-forwarded-for": value }));

test("uses an IPv4 address as is", () => assert.equal(ip("203.0.113.7"), "203.0.113.7"));

test("trusts only the rightmost entry", () =>
  assert.equal(ip("1.2.3.4, 5.6.7.8, 203.0.113.7"), "203.0.113.7"));

test("cuts IPv6 to /64", () => {
  assert.equal(ip("2001:db8:1:2:3:4:5:6"), "2001:db8:1:2::/64");
  assert.equal(ip("2001:DB8:1:2::9"), "2001:db8:1:2::/64");
  assert.equal(ip("2001:db8::1"), "2001:db8:0:0::/64");
  assert.equal(ip("::1"), "0:0:0:0::/64");
});

test("treats IPv4-mapped IPv6 as IPv4", () => assert.equal(ip("::ffff:203.0.113.7"), "203.0.113.7"));

test("falls back to a shared key", () => {
  assert.equal(ip(), "local");
  assert.equal(ip("not-an-ip"), "local");
});

test("hash depends on the salt and hides the address", () => {
  const hash = hashIp("203.0.113.7", "a");
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.notEqual(hash, hashIp("203.0.113.7", "b"));
});

test("shows visitors their full address, also when it is IPv4 inside IPv6", () => {
  const ip = (value: string) => visitorIp(new Headers({ "x-forwarded-for": value }));
  assert.equal(ip("6.6.6.6, 1.2.3.4"), "1.2.3.4");
  assert.equal(ip("2001:DB8:0:0::1"), "2001:db8::1");
  assert.equal(ip("::ffff:1.2.3.4"), "1.2.3.4");
  assert.equal(ip("unknown"), null);
});
