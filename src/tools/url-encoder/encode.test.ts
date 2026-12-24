import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeUrl, encodeAddress, encodeValue } from "./encode";

const first = (result: { values?: { value: string }[] }) => result.values![0].value;

test("encodes a value completely", () => {
  assert.equal(first(encodeValue("a b&c=d/é(1)")), "a%20b%26c%3Dd%2F%C3%A9%281%29");
});

test("keeps the structure of an address and codes that are there", () => {
  assert.equal(first(encodeAddress("https://example.com/a b?q=é&x=%20y#z")), "https://example.com/a%20b?q=%C3%A9&x=%20y#z");
});

test("decodes, and offers + as a space", () => {
  assert.equal(first(decodeUrl("a%20b%26%C3%A9")), "a b&é");
  assert.deepEqual(decodeUrl("a+b").values!.map((v) => v.value), ["a+b", "a b"]);
});

test("explains broken codes", () => {
  assert.throws(() => decodeUrl("100% sure"), /"% s" is not a valid code/);
  assert.throws(() => decodeUrl("%C3"), /cut off/);
});

test("does not fail on half a character", () => {
  assert.equal(first(encodeValue("\ud83d")), "%EF%BF%BD");
});
