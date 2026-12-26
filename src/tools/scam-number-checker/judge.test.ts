import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMobile } from "@/lib/phone";
import { checkChat } from "@/tools/scam-chat-checker/rules";
import { EXAMPLE } from "./example";
import { judge } from "./judge";
import { SITES } from "./official-sites";

const judgeText = (text: string) => judge(checkChat(text).signs);

test("a number alone is not judged", () => {
  const { level, reasons } = judge(null);
  assert.equal(level, "neutral");
  assert.match(reasons.join(), /nothing about who uses it/);
});

test("the four tricks are found", () => {
  for (const [text, reason] of [
    ["Buka undangannya di https://example.com/undangan.apk", /install a file/],
    ["Tolong kirimkan kode OTP yang barusan masuk", /code, PIN or password/],
    ["Selamat! Nomor Anda terpilih mendapatkan hadiah Rp 10 juta", /won something/],
    ["Segera transfer Rp 500.000 sebelum jam 3", /Hurries you to pay/],
  ] as const) {
    const { level, reasons } = judgeText(text);
    assert.ok(level === "danger" || level === "caution", text);
    assert.match(reasons.join(), reason);
  }
  assert.equal(judgeText("Tolong kirimkan kode OTP yang barusan masuk").level, "danger");
});

test("a message without signs is never called safe", () => {
  for (const text of ["Besok jadi makan siang bareng?", "Halo kak, paketnya sudah sampai", "Hubungi lewat WA ya"]) {
    const { level, reasons } = judgeText(text);
    assert.equal(level, "caution", text);
    assert.match(reasons.join(), /not checked/);
  }
});

test("the example works", () => {
  assert.ok(parseMobile(EXAMPLE.number).number);
  assert.equal(judgeText(EXAMPLE.message).level, "danger");
});

test("the sites are the official ones, without anything about the number", () => {
  assert.deepEqual(SITES.map(({ links }) => new URL(links[0].href).hostname), ["aduannomor.id", "cekrekening.id", "iasc.ojk.go.id"]);
  for (const { href } of SITES.flatMap(({ links }) => links)) assert.match(href, /^https:\/\/[a-z.]+\/[a-zA-Z0-9/-]*$/);
});
