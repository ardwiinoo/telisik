import assert from "node:assert/strict";
import { test } from "node:test";
import { ToolError } from "@/lib/tool-error";
import type { WhoisResult } from "@/tools/whois/types";
import { checkAddresses, domainsToCheck, findAddresses } from "./address-rules";
import { rate, type Strength } from "@/lib/signs";
import { checkOffer } from "./check";
import type { Offer } from "./types";

const offer = (part: Partial<Offer>): Offer => ({ text: "Staf gudang", link: "", email: "", company: "", address: "", ...part });
const ids = (part: Partial<Offer>) => checkAddresses(findAddresses(offer(part))).map((sign) => sign.id);
const registered = (days: number) => async (domain: string): Promise<WhoisResult> => ({
  status: "found", domain, checkedAt: "",
  registration: { registrar: null, registeredAt: new Date(Date.now() - days * 86_400_000 - 1_000).toISOString(), expiresAt: null, changedAt: null, states: [], nameservers: [], dnssec: null },
});

test("rates by the strength of the signs", () => {
  const of = (...strengths: Strength[]) => rate(strengths.map((strength) => ({ strength })));
  assert.equal(of(), "low");
  assert.equal(of("weak", "weak"), "low");
  assert.equal(of("weak", "weak", "weak"), "medium");
  assert.equal(of("medium"), "medium");
  assert.equal(of("medium", "medium"), "high");
  assert.equal(of("strong"), "high");
});

test("finds each sign in links and email addresses", () => {
  assert.deepEqual(ids({ text: "Unduh di https://files.example.com/undangan.apk?x=1" }), ["app-file"]);
  assert.deepEqual(ids({ link: "http://203.0.113.7/daftar" }), ["ip-link"]);
  assert.deepEqual(ids({ link: "https://pеrtamina.com" }), ["lookalike"]);
  assert.deepEqual(ids({ link: "https://xn--80ak6aa92e.com/" }), ["lookalike"]);
  assert.deepEqual(ids({ text: "Daftar di lowongan-kita.blogspot.com" }), ["site-builder"]);
  assert.deepEqual(ids({ link: "https://pertamina-recruitment.com" }), ["recruiting-domain"]);
  assert.deepEqual(ids({ text: "Klik bit.ly/abc123." }), ["short-link"]);
  assert.deepEqual(ids({ email: "hrd.ptmaju@gmail.com" }), ["free-email"]);
  assert.deepEqual(ids({ email: "hrd@maju.co.id", link: "https://example.com" }), ["different-domains"]);
});

test("finds nothing in the addresses of an ordinary offer", () => {
  for (const part of [
    { email: "hr@maju.co.id", link: "https://karir.maju.co.id/lamar" },
    { link: "https://www.linkedin.com/jobs/view/1", text: "Kirim CV ke hr@maju.co.id" },
    { text: "Gaji UMR.Kami menerima lulusan S1.Lokasi Jakarta" },
  ]) assert.deepEqual(ids(part), [], JSON.stringify(part));
});

test("asks only about registered domains that say something", () => {
  const domains = (part: Partial<Offer>) => domainsToCheck(findAddresses(offer(part)));
  assert.deepEqual(domains({ link: "https://karir.example.com/apply?id=7" }), ["example.com"]);
  assert.deepEqual(domains({ email: "a@gmail.com", text: "bit.ly/x wa.me/62812 https://www.linkedin.com/in/x http://203.0.113.7" }), []);
  assert.deepEqual(domains({ email: "hr@d.com", text: "https://a.com https://b.com https://c.com" }), ["d.com", "a.com", "b.com"]);
});

test("reports the age of domains", async () => {
  const check = (days: number) => checkOffer(offer({ email: "hr@maju.co.id" }), registered(days));
  const young = await check(10);
  assert.equal(young.risk, "high");
  assert.equal(young.signs[0].title, "Uses a domain that is only 10 days old");
  assert.equal((await check(200)).signs[0].strength, "weak");
  const old = await check(4_000);
  assert.deepEqual([old.risk, old.signs, old.domains.length], ["low", [], 1]);
});

test("a domain nobody registered is a strong sign", async () => {
  const { risk, signs } = await checkOffer(offer({ link: "https://maju-jaya.com" }), async (domain) => ({ status: "not_registered", domain, checkedAt: "" }));
  assert.deepEqual([risk, signs[0].id], ["high", "unregistered-maju-jaya.com"]);
});

test("says when an age could not be found, and keeps the rest", async () => {
  const { signs, domains } = await checkOffer(offer({ email: "hr@maju.co.id", text: "transfer biaya seragam Rp 100.000" }), async () => {
    throw new ToolError(504, "upstream_timeout", "The registry took too long.");
  });
  assert.equal(signs[0].id, "payment");
  assert.deepEqual(domains, [{ domain: "maju.co.id", known: false, reason: "The registry took too long." }]);
});

test("rates whole offers", async () => {
  const fake = await checkOffer(offer({ text: "SELAMAT! Anda diterima di PT Maju. Gaji 20 juta, lulusan SMA. Transfer biaya administrasi Rp 250.000 dan hubungi Telegram @hrd_maju", email: "hrdmaju@gmail.com" }), registered(4_000));
  assert.equal(fake.risk, "high");
  assert.deepEqual(fake.signs.map((sign) => sign.id), ["payment", "salary", "telegram", "free-email"]);
  const shop = await checkOffer(offer({ text: "Toko Roti Ibu mencari kasir. Gaji Rp 3.500.000 per bulan. Kirim lamaran lewat WA 08123456789 atau tokoroti@gmail.com. Tidak dipungut biaya." }), registered(4_000));
  assert.equal(shop.risk, "low");
});
