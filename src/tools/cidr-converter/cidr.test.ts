import assert from "node:assert/strict";
import { test } from "node:test";
import { convertRanges } from "./cidr";

const convert = (text: string) => convertRanges(text).values![0].value.split("\n");

test("turns blocks into ranges", () => {
  assert.deepEqual(convert("10.0.0.0/22, 10.1.2.3/8"), ["10.0.0.0 - 10.0.3.255", "10.0.0.0 - 10.255.255.255"]);
  assert.deepEqual(convert("10.0.0.0 255.255.255.0"), ["10.0.0.0 - 10.0.0.255"]);
  assert.deepEqual(convert("2001:db8::/126"), ["2001:db8:: - 2001:db8::3"]);
});

test("turns ranges into the fewest blocks", () => {
  assert.deepEqual(convert("10.0.0.1 - 10.0.0.6"), ["10.0.0.1/32", "10.0.0.2/31", "10.0.0.4/31", "10.0.0.6/32"]);
  assert.deepEqual(convert("10.0.0.0-10.0.0.255"), ["10.0.0.0/24"]);
  assert.deepEqual(convert("::1 to ::2"), ["::1/128", "::2/128"]);
});

test("names what is wrong", () => {
  assert.throws(() => convert("10.0.0.6 - 10.0.0.1"), /ends before it starts/);
  assert.throws(() => convert("10.0.0.6 - ::1"), /mixes IPv4 and IPv6/);
  assert.throws(() => convert("10.0.0.0/8\nhello"), /"hello" is neither/);
  assert.deepEqual(convertRanges(" \n"), {});
});
