import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeDns } from "@/tools/dns-lookup/fake-dns";
import { findImitation, isOneOff } from "./brands";
import { findLookalikeDomains } from "./check";
import { MAX_VARIANTS, variantsOf } from "./variants";

test("makes the usual variants, each once and never the name itself", () => {
  const names = variantsOf("example.com").map(({ domain }) => domain);
  for (const name of ["exmple.com", "examlpe.com", "exammple.com", "exarnple.com", "examp1e.com", "example.co.id", "example-login.com", "ex-ample.com", "ezample.com", "xn--exmple-qta.com"]) assert.ok(names.includes(name), name);
  assert.ok(!names.includes("example.com"));
  assert.equal(new Set(names).size, names.length);
  assert.ok(names.length <= MAX_VARIANTS);
});

test("keeps an ending of two parts and handles short, long and international names", () => {
  assert.ok(variantsOf("bca.co.id").some(({ domain }) => domain === "bac.co.id"));
  assert.ok(variantsOf("x.id").every(({ domain }) => /^[a-z0-9-]+\.[a-z.]+$/.test(domain)));
  assert.ok(variantsOf(`${"a".repeat(63)}.com`).every(({ domain }) => domain.split(".")[0].length <= 63));
  const international = variantsOf("xn--mnchen-3ya.de").map(({ domain }) => domain);
  assert.ok(international.includes("xn--mnchen-login-dlb.de") && international.includes("xn--mnche-kva.de"), international.join(" "));
  assert.ok(variantsOf("space.com").some(({ how }) => how === "Cyrillic letters"));
});

test("one typing mistake", () => {
  for (const [a, b] of [["gojek", "gojk"], ["gojek", "gojeek"], ["gojek", "gojak"], ["gojek", "goejk"]]) assert.ok(isOneOff(a, b), b);
  for (const [a, b] of [["gojek", "gojek"], ["gojek", "gokje"], ["gojek", "go"]]) assert.ok(!isOneOff(a, b), b);
});

test("recognises imitations", () => {
  const cases = { "klikbca-login.com": "BCA", "bca.co.id.secure-check.com": "BCA", "tokopedla.com": "Tokopedia", "t0kopedia.shop": "Tokopedia", "promo-shopee.xyz": "Shopee", "shopee.click": "Shopee", "dana-hadiah.com": "DANA", "xn--80ak6aa92e.com": "Apple", "instagrarn.com": "Instagram", "whatsapp-web.info": "WhatsApp", "bri-verifikasi.my.id": "BRI", "login.telkomsel.poin.top": "Telkomsel" };
  for (const [host, name] of Object.entries(cases)) assert.equal(findImitation(host)?.name, name, host);
});

test("leaves official and unrelated names alone", () => {
  for (const host of ["bca.co.id", "www.bca.co.id", "mybca.bca.co.id", "shopee.sg", "shopee.com.my", "google.de", "dana-desa.go.id", "danau.com", "yayasandana.org", "mandiri.sch.id", "tokomandiri.com", "bandara.com", "applepie.com", "example.com", "gramedia.com", "brightside.com", "danareksa.co.id", "grabcad.com", "jago-masak.com"]) assert.equal(findImitation(host), null, host);
});

test("lists registered names, marks the same owner and counts failures", async () => {
  const dns = fakeDns({
    "NS example.com": ["ns1.own.test.", "ns2.own.test."],
    "NS example.net": ["ns2.own.test.", "ns1.own.test."],
    "NS exmple.com": ["ns1.other.test."],
    "MX exmple.com": ["10 mail.other.test."],
    "NS exampel.com": ["ns1.other.test."],
    "MX exampel.com": ["0 ."],
  });
  const report = await findLookalikeDomains("www.example.com", dns);
  assert.deepEqual([report.notice.level, report.notice.title], ["caution", "2 lookalikes of example.com are registered"]);
  assert.equal((await findLookalikeDomains("klikbca-login.com", fakeDns({}))).notice.level, "danger");
  assert.equal((await findLookalikeDomains("example.com", fakeDns({}))).notice.level, "safe");
  assert.deepEqual(report.lists![0].items.map(({ value, tag }) => [value, tag]), [["exmple.com", "can receive email"], ["exampel.com", undefined]]);
  assert.deepEqual(report.lists![1].items.map(({ value }) => value), ["example.net"]);
  assert.ok(!report.rows!.some(({ label }) => label === "Could not be checked"));
});

test("states what could not be checked, and stops when too much fails", async () => {
  const dns = (share: number) => {
    let count = 0;
    return (async (url: string) => {
      const name = new URL(url).searchParams.get("name");
      if (name !== "example.com" && ++count % share === 0) return new Response("", { status: 500 });
      return Response.json({ Status: 3 });
    }) as typeof fetch;
  };
  const report = await findLookalikeDomains("example.com", dns(10));
  assert.ok(Number(report.rows!.find(({ label }) => label === "Could not be checked")!.value) > 5);
  assert.deepEqual([report.notice.level, report.notice.title], ["caution", "None found, but not every name was checked"]);
  await assert.rejects(findLookalikeDomains("example.com", dns(2)), /having problems/);
});
