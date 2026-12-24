import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeBase32, encodeBase32 } from "./codec";

// RFC 4648, section 10
const VECTORS = { f: "MY======", fo: "MZXQ====", foo: "MZXW6===", foob: "MZXW6YQ=", fooba: "MZXW6YTB", foobar: "MZXW6YTBOI======" };

test("matches RFC 4648 in both directions", () => {
  for (const [text, encoded] of Object.entries(VECTORS)) {
    assert.equal(encodeBase32(text).values![0].value, encoded);
    assert.equal(decodeBase32(encoded).values![0].value, text);
  }
});

test("accepts lowercase, groups and missing padding", () => {
  assert.equal(decodeBase32("mzxw 6ytb-oi").values![0].value, "foobar");
});

test("keeps accents", () => {
  assert.equal(decodeBase32(encodeBase32("héllo 👋").values![0].value).values![0].value, "héllo 👋");
});

test("explains broken input", () => {
  assert.throws(() => decodeBase32("MZXW1"), /does not use the character "1"/);
  assert.throws(() => decodeBase32("MZX"), /incomplete/);
});
