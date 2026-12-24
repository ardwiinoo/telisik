import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeDigits, encodeText } from "./convert";

test("encodes text", () => {
  assert.deepEqual(encodeText("Hé").values!.map((v) => v.value), ["48 c3 a9", "01001000 11000011 10101001"]);
});

test("decodes every common way of writing bytes", () => {
  for (const input of ["0x48 0x69", "4869", "48:69", "48, 69", "\\x48\\x69", "48\n69"]) assert.equal(decodeDigits(input, "hex").values![0].value, "Hi", input);
  for (const input of ["01001000 01101001", "0b01001000,0b01101001", "0100100001101001"]) assert.equal(decodeDigits(input, "binary").values![0].value, "Hi", input);
});

test("shows bytes that are not text", () => {
  assert.equal(decodeDigits("FFD8", "hex").values![0].value, "ff d8");
});

test("explains broken input", () => {
  assert.throws(() => decodeDigits("48 6g", "hex"), /"g" is not a digit/);
  assert.throws(() => decodeDigits("486", "hex"), /2 digits, and 1 are left over/);
  assert.throws(() => decodeDigits("0102", "binary"), /"2" is not a digit/);
});
