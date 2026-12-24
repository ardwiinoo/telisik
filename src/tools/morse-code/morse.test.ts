import assert from "node:assert/strict";
import { test } from "node:test";
import { InputError } from "@/lib/text-tool";
import { decodeMorse, encodeMorse } from "./morse";

test("encodes words", () => {
  assert.equal(encodeMorse("Halo  dunia 5!").values![0].value, ".... .- .-.. --- / -.. ..- -. .. .- / ..... -.-.--");
});

test("names characters without a code", () => {
  const result = encodeMorse("A€");
  assert.equal(result.values![0].value, ".-");
  assert.match(result.notice!.text!, /€/);
  assert.throws(() => encodeMorse("€"), InputError);
});

test("decodes common ways of writing it", () => {
  for (const input of ["... --- ... / .-", "··· ——— ··· | ·−", "... --- ...\n.-", "… --- …   .-"]) assert.equal(decodeMorse(input).values![0].value, "SOS A", input);
});

test("decodes everything it encodes", () => {
  const text = `THE 0123456789 ( . , ? ' ! / ) & : ; = + - _ " @`;
  assert.equal(decodeMorse(encodeMorse(text).values![0].value).values![0].value, text);
});

test("reports unknown codes and other characters", () => {
  const result = decodeMorse(".- ........");
  assert.equal(result.values![0].value, "A\ufffd");
  assert.match(result.notice!.text!, /\.{8}/);
  assert.throws(() => decodeMorse("abc"), /"a" is not Morse code/);
});
