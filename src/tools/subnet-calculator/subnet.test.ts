import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateSubnet } from "./subnet";

const rows = (text: string) => Object.fromEntries(calculateSubnet(text).rows!.map(({ label, value }) => [label, value]));

test("works out an IPv4 network from any address in it", () => {
  assert.deepEqual(rows("192.168.1.10/24"), {
    Network: "192.168.1.0/24", "Your address": "192.168.1.10", "First usable": "192.168.1.1", "Last usable": "192.168.1.254", Broadcast: "192.168.1.255",
    "Usable addresses": "254", "Subnet mask": "255.255.255.0", "Wildcard mask": "0.0.0.255", "Used for": "Private network",
  });
  assert.equal(rows("10.0.0.5 255.255.255.0").Network, "10.0.0.0/24");
});

test("every address of a /31 and /32 is usable", () => {
  const pair = rows("10.0.0.0/31");
  assert.deepEqual([pair["First usable"], pair["Last usable"], pair["Usable addresses"], pair.Broadcast], ["10.0.0.0", "10.0.0.1", "2", undefined]);
  assert.equal(rows("10.0.0.7/32")["Usable addresses"], "1");
  assert.equal(rows("0.0.0.0/0")["Usable addresses"], "4,294,967,294");
});

test("works for IPv6", () => {
  const net = rows("2001:db8::1/48");
  assert.equal(net["Last usable"], "2001:db8:0:ffff:ffff:ffff:ffff:ffff");
  assert.equal(net["Usable addresses"], "2^80");
  assert.equal(net["Networks of /64 inside"], "65,536");
});

test("splits, but not without end", () => {
  const { lists } = calculateSubnet("192.168.1.0/24", { extra: "/26" });
  assert.deepEqual(lists![0].items.map(({ value }) => value), ["192.168.1.0/26", "192.168.1.64/26", "192.168.1.128/26", "192.168.1.192/26"]);
  const many = calculateSubnet("::/0", { extra: "128" }).lists![0];
  assert.equal(many.items.length, 1_024);
  assert.match(many.title, /^2\^128 networks of \/128, the first 1,024/);
  assert.throws(() => calculateSubnet("10.0.0.0/24", { extra: "/24" }), /between \/25 and \/32/);
  assert.throws(() => calculateSubnet("hello"), /Write a network/);
  assert.deepEqual(calculateSubnet(" "), {});
});
