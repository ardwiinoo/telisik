import assert from "node:assert/strict";
import { createDecipheriv, pbkdf2Sync } from "node:crypto";
import { test } from "node:test";
import { decrypt, encrypt } from "./encrypt";

const seal = async (text: string, password = "kata sandi panjang") => (await encrypt(text, password)).values![0].value;

test("decrypts what it encrypted, and never gives the same text twice", async () => {
  const text = "héllo 👋\nbaris dua";
  const [a, b] = await Promise.all([seal(text), seal(text)]);
  assert.notEqual(a, b);
  assert.equal((await decrypt(`  ${a.slice(0, 30)}\n${a.slice(30)} `, "kata sandi panjang")).values![0].value, text);
});

test("follows the format the page describes", async () => {
  const all = Buffer.from((await seal("rahasia")).replace("telisik1.", ""), "base64");
  const key = pbkdf2Sync("kata sandi panjang", all.subarray(0, 16), 600_000, 32, "sha256");
  const decipher = createDecipheriv("aes-256-gcm", key, all.subarray(16, 28)).setAuthTag(all.subarray(-16));
  assert.equal(decipher.update(all.subarray(28, -16), undefined, "utf8") + decipher.final("utf8"), "rahasia");
});

test("gives nothing for a wrong password or a changed text", async () => {
  const sealed = await seal("rahasia");
  await assert.rejects(decrypt(sealed, "salah"), /password is wrong, or the encrypted text was changed/);
  const at = 40;
  const changed = sealed.slice(0, at) + (sealed[at] === "A" ? "B" : "A") + sealed.slice(at + 1);
  await assert.rejects(decrypt(changed, "kata sandi panjang"), /was changed/);
});

test("explains missing or damaged input", async () => {
  await assert.rejects(encrypt("a", ""), /Enter a password/);
  await assert.rejects(decrypt("hello", "x"), /not encrypted here/);
  for (const text of ["telisik1.", "telisik1.abc", "telisik1.%%%%", "telisik1.AAAA"]) await assert.rejects(decrypt(text, "x"), /damaged/, text);
  assert.match((await encrypt("a", "pendek")).notice!.title, /short/);
});
