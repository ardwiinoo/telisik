import assert from "node:assert/strict";
import { test } from "node:test";
import { blocksOf, kindOf, lastOf, parseBlock, showBlock, toAddress, toNumber } from "./ip-math";

const blocks = (from: string, to: string) => blocksOf(toNumber(from)!.version, toNumber(from)!.value, toNumber(to)!.value).map(showBlock);

test("turns addresses into numbers and back", () => {
  assert.equal(toNumber("1.2.3.4")!.value, BigInt(16_909_060));
  for (const ip of ["0.0.0.0", "255.255.255.255", "::", "::1", "2001:db8::ff00:42:8329", "ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff"]) {
    const { version, value } = toNumber(ip)!;
    assert.equal(toAddress(version, value), ip);
  }
});

test("reads blocks in every notation", () => {
  const show = (text: string) => {
    const block = parseBlock(text);
    return block && showBlock(block);
  };
  assert.equal(show("192.168.1.77/24"), "192.168.1.0/24");
  assert.equal(show("10.0.0.5 255.255.255.0"), "10.0.0.0/24");
  assert.equal(show("10.0.0.5/0.0.0.255"), "10.0.0.0/24");
  assert.equal(show("10.0.0.5"), "10.0.0.5/32");
  assert.equal(show("2001:db8::1 / 48"), "2001:db8::/48");
  assert.equal(show("1.2.3.4/0"), "0.0.0.0/0");
  for (const wrong of ["10.0.0.0/33", "10.0.0.0/255.0.255.0", "::/129", "a/8", "10.0.0.0/8/9", "::/255.0.0.0", ""]) assert.equal(show(wrong), null, wrong);
});

test("finds the fewest blocks for a range", () => {
  assert.deepEqual(blocks("10.0.0.1", "10.0.0.6"), ["10.0.0.1/32", "10.0.0.2/31", "10.0.0.4/31", "10.0.0.6/32"]);
  assert.deepEqual(blocks("0.0.0.0", "255.255.255.255"), ["0.0.0.0/0"]);
  assert.deepEqual(blocks("10.0.0.7", "10.0.0.7"), ["10.0.0.7/32"]);
  assert.deepEqual(blocks("2001:db8::", "2001:db8::1:ffff"), ["2001:db8::/111"]);
  assert.equal(blocks("::1", "ffff:ffff:ffff:ffff:ffff:ffff:ffff:fffe").length, 254);
});

test("knows what blocks are for", () => {
  const kind = (text: string) => kindOf(parseBlock(text)!);
  assert.equal(kind("192.168.4.0/22"), "Private network");
  assert.equal(kind("8.8.8.0/24"), "Public internet");
  assert.equal(kind("0.0.0.0/0"), "Partly reserved");
  assert.equal(kind("fd00::/8"), "Private network (ULA)");
  assert.equal(kind("2606:4700::/32"), "Public internet");
  assert.equal(toAddress(4, lastOf(parseBlock("192.168.4.0/22")!)), "192.168.7.255");
});
