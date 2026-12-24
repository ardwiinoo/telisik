import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { test } from "node:test";
import { checksumsOf, compare, readExpected } from "./checksums";

const NAMES = { MD5: "md5", "SHA-1": "sha1", "SHA-256": "sha256", "SHA-384": "sha384", "SHA-512": "sha512" };

test("matches Node's hashes", async () => {
  for (const size of [0, 1, 64, 1_000_003]) {
    const bytes = new Uint8Array(randomBytes(size));
    assert.deepEqual(await checksumsOf(bytes), Object.entries(NAMES).map(([label, name]) => ({ label, value: createHash(name).update(bytes).digest("hex") })));
  }
});

test("hashes a part of a larger buffer", async () => {
  const bytes = new Uint8Array(randomBytes(300)).subarray(7, 207);
  assert.equal((await checksumsOf(bytes))[0].value, createHash("md5").update(bytes).digest("hex"));
});

test("finds the hash in pasted text", () => {
  const sha = "a".repeat(64);
  for (const text of [sha, sha.toUpperCase(), `sha256:${sha}`, `${sha}  setup.exe`, `SHA256 (setup.exe) = ${sha}`, ` ${sha}\n`]) assert.deepEqual(readExpected(text), { label: "SHA-256", value: sha }, text);
  assert.equal(readExpected("d41d8cd98f00b204e9800998ecf8427e")?.label, "MD5");
  for (const text of ["", "abc", "a".repeat(63), "a".repeat(65), "g".repeat(64)]) assert.equal(readExpected(text), null);
});

test("compares", async () => {
  const checksums = await checksumsOf(new TextEncoder().encode("abc") as Uint8Array<ArrayBuffer>);
  assert.equal(compare(checksums, ""), null);
  assert.equal(compare(checksums, "nonsense"), "invalid");
  assert.deepEqual([compare(checksums, "900150983CD24FB0D6963F7D28E17F72")].map((result) => typeof result === "object" && result?.title), ["The MD5 matches"]);
  assert.deepEqual([compare(checksums, "0".repeat(64))].map((result) => typeof result === "object" && result?.tone), ["danger"]);
});
