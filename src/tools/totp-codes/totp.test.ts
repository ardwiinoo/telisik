import assert from "node:assert/strict";
import { test } from "node:test";
import { codeAt, readKey, secondsLeft, type Hash } from "./totp";

// RFC 6238, appendix B. The key is the same text, as long as the hash.
const key = (length: number) => new TextEncoder().encode("1234567890".repeat(7).slice(0, length));
const KEYS: Record<Hash, Uint8Array> = { "SHA-1": key(20), "SHA-256": key(32), "SHA-512": key(64) };
const VECTORS: [seconds: number, ...codes: [string, string, string]][] = [
  [59, "94287082", "46119246", "90693936"],
  [1111111109, "07081804", "68084774", "25091201"],
  [1111111111, "14050471", "67062674", "99943326"],
  [1234567890, "89005924", "91819424", "93441116"],
  [2000000000, "69279037", "90698825", "38618901"],
  [20000000000, "65353130", "77737706", "47863826"],
];
test("matches the test values of RFC 6238", async () => {
  for (const [seconds, ...codes] of VECTORS)
    for (const [index, hash] of (["SHA-1", "SHA-256", "SHA-512"] as const).entries()) assert.equal(await codeAt({ secret: KEYS[hash], digits: 8, period: 30, hash }, seconds * 1_000), codes[index], `${hash} ${seconds}`);
});

test("reads plain keys as sites show them", () => {
  assert.deepEqual([...readKey("jbsw y3dp ehpk 3pxp").secret], [...readKey("JBSWY3DPEHPK3PXP").secret]);
  assert.equal(readKey("JBSWY3DPEHPK3PXP").digits, 6);
});

test("reads otpauth addresses", () => {
  const read = readKey("otpauth://totp/Contoh:budi%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=Contoh&algorithm=SHA256&digits=8&period=60");
  assert.deepEqual([read.label, read.hash, read.digits, read.period], ["Contoh:budi@example.com", "SHA-256", 8, 60]);
  assert.equal(readKey("otpauth://totp/budi?secret=JBSWY3DPEHPK3PXP&issuer=Contoh").label, "Contoh: budi");
});

test("explains what is wrong", () => {
  const cases: [string, RegExp][] = [["JBSW1", /"1"/], ["JBSW", /too short/], ["https://example.com", /web address/], ["otpauth://hotp/a?secret=JBSWY3DPEHPK3PXP", /counts uses/], ["otpauth://totp/a", /Enter the key/], ["otpauth://totp/a?secret=JBSWY3DPEHPK3PXP&digits=40", /digits/], ["otpauth://totp/a?secret=JBSWY3DPEHPK3PXP&algorithm=MD5", /not supported/]];
  for (const [text, message] of cases) assert.throws(() => readKey(text), message, text);
});

test("counts down", () => assert.deepEqual([secondsLeft(30, 0), secondsLeft(30, 29_999), secondsLeft(30, 30_000)], [30, 1, 30]));
