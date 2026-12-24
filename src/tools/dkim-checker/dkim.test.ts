import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { test } from "node:test";
import { fakeDns } from "@/tools/dns-lookup/fake-dns";
import { checkDkim, COMMON_SELECTORS, parseSelector, readDkim } from "./dkim";

const rsa = (bits: number, type: "spki" | "pkcs1" = "spki") => generateKeyPairSync("rsa", { modulusLength: bits }).publicKey.export({ type, format: "der" }).toString("base64");
const read = (record: string) => readDkim("s", "s._domainkey.example.com", record);

test("measures keys", () => {
  const good = read(`v=DKIM1; k=rsa; p=${rsa(2048)}`);
  assert.deepEqual([good.status, good.kind, good.remarks], ["good", "RSA, 2048 bits", []]);
  const weak = read(`p=${rsa(1024)}`);
  assert.deepEqual([weak.status, weak.kind], ["weak", "RSA, 1024 bits"]);
  assert.match(weak.remarks[0], /Use 2048/);
  assert.equal(read(`k=rsa; p=${rsa(2048, "pkcs1")}`).kind, "RSA, 2048 bits");
  assert.equal(read(`v=DKIM1; k=ed25519; p=${Buffer.alloc(32, 7).toString("base64")}`).status, "good");
});

test("tells withdrawn from damaged", () => {
  assert.equal(read("v=DKIM1; p=").status, "revoked");
  assert.equal(read(`v=DKIM1; p=${rsa(2048).slice(0, 100)}`).status, "damaged");
  assert.equal(read("k=ed25519; p=AAAA").status, "damaged");
  assert.match(read(`t=y:s; p=${rsa(2048)}`).remarks[0], /Test mode/);
});

test("reads selectors as people paste them", () => {
  assert.equal(parseSelector(" Selector1 "), "selector1");
  assert.equal(parseSelector("google._domainkey.example.com"), "google");
  assert.equal(parseSelector("2024.key-1"), "2024.key-1");
  assert.equal(parseSelector(""), "");
  for (const wrong of ["a b", "s=google; d=example.com", "-x", "a..b"]) assert.equal(parseSelector(wrong), null, wrong);
});

test("asks for one selector, or tries common ones", async () => {
  const zone = { "TXT google._domainkey.example.com": [`"v=DKIM1; p=${rsa(2048)}"`], "TXT mail._domainkey.example.com": ['"v=spf1 -all"'] };
  const guessed = await checkDkim("example.com", "", fakeDns(zone));
  assert.deepEqual(guessed.keys.map(({ selector }) => selector), ["google"]);
  const asked = await checkDkim("example.com", "other", fakeDns(zone));
  assert.deepEqual([asked.keys.length, asked.tried], [0, ["other"]]);
});

test("a withdrawn key for every name means no mail", async () => {
  const zone = Object.fromEntries(COMMON_SELECTORS.map((name) => [`TXT ${name}._domainkey.example.com`, ['"v=DKIM1; p="']]));
  const result = await checkDkim("example.com", "", fakeDns(zone));
  assert.deepEqual([result.sendsNoMail, result.keys.length], [true, 1]);
});

test("does not say none when lookups fail", async () => {
  const zone = Object.fromEntries(COMMON_SELECTORS.slice(0, 20).map((name) => [`TXT ${name}._domainkey.example.com`, "failed" as const]));
  await assert.rejects(checkDkim("example.com", "", fakeDns(zone)), { code: "upstream_error" });
});
