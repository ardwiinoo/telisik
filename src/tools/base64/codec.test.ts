import assert from "node:assert/strict";
import { test } from "node:test";
import { InputError } from "@/lib/text-tool";
import { decodeBase64, encodeBase64 } from "./codec";

const value = (result: { values?: { value: string }[] }, index = 0) => result.values![index].value;

test("encodes UTF-8, also for URLs", () => {
  assert.equal(value(encodeBase64("héllo")), "aMOpbGxv");
  assert.equal(value(encodeBase64("??>>a")), "Pz8+PmE=");
  assert.equal(value(encodeBase64("??>>a"), 1), "Pz8-PmE");
});

test("decodes what it encoded, also when long", () => {
  for (const text of ["héllo 👋\nbaris dua", "é".repeat(50_000)])
    for (const index of [0, 1]) assert.equal(value(decodeBase64(value(encodeBase64(text), index))), text);
});

test("accepts line breaks and data addresses", () => {
  assert.equal(value(decodeBase64("aGVs\n bG8=\n")), "hello");
  assert.equal(value(decodeBase64("data:text/plain;base64,aGVsbG8=")), "hello");
});

test("shows binary data in hexadecimal", () => {
  const result = decodeBase64("/9j/4A==");
  assert.equal(value(result), "ff d8 ff e0");
  assert.equal(result.notice?.title, "This is not text");
});

test("explains broken input", () => {
  assert.throws(() => decodeBase64("héllo"), /does not use the character "é"/);
  assert.throws(() => decodeBase64("YQ==YQ=="), InputError);
  assert.throws(() => decodeBase64("aGVsb"), /incomplete/);
  assert.throws(() => decodeBase64("  "), InputError);
});
