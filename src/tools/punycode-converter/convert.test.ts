import assert from "node:assert/strict";
import { test } from "node:test";
import { InputError } from "@/lib/text-tool";
import { convertNames, toReadable } from "./convert";

const convert = (input: string) => convertNames(input).values![0].value;

test("converts in both directions", () => {
  assert.equal(convert("München.de"), "xn--mnchen-3ya.de");
  assert.equal(convert("xn--mnchen-3ya.de"), "münchen.de");
  assert.equal(convert("例え.jp, XN--R8JZ45G.jp"), "xn--r8jz45g.jp\n例え.jp");
  assert.equal(convert("https://www.münchen.de/x"), "www.xn--mnchen-3ya.de");
});

test("says when there is nothing to convert", () => {
  assert.equal(convertNames("example.com").notice!.title, "Nothing to convert");
  assert.deepEqual(convertNames("  \n"), {});
});

test("names what is damaged", () => {
  assert.throws(() => convert("example.com\nxn--a.com"), (error) => error instanceof InputError && /^xn--a\.com is damaged/.test(error.message));
  assert.throws(() => convert("hello"), InputError);
  // Decodes to plain letters, which must not be written this way.
  assert.equal(toReadable("xn--example-.com"), null);
});
