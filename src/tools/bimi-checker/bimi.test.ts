import assert from "node:assert/strict";
import { test } from "node:test";
import type { SafeResponse } from "@/server/safe-fetch";
import { fakeDns } from "@/tools/dns-lookup/fake-dns";
import { askCloudflare } from "@/tools/email-auth-checker/check";
import { checkBimi, checkCertificate, checkLogo } from "./bimi";

const LOGO = '<svg version="1.2" baseProfile="tiny-ps" xmlns="http://www.w3.org/2000/svg"><title>Toko</title></svg>';
const RECORD = '"v=BIMI1; l=https://example.com/logo.svg; a="';
const site = (body = LOGO, status = 200) => async () => ({ status, body: Buffer.from(body), truncated: false }) as SafeResponse;

async function check(zone: Parameters<typeof fakeDns>[0], fetcher = site(), domain = "example.com") {
  const result = await checkBimi(domain, askCloudflare(fakeDns(zone)), fetcher);
  assert.ok(result.status === "found");
  return { ...result, blocks: result.findings.filter(({ blocks }) => blocks).map(({ text }) => text) };
}
const dmarc = (record: string) => ({ "TXT default._bimi.example.com": [RECORD], "TXT _dmarc.example.com": [`"v=DMARC1; ${record}"`] });

test("a strict policy and a valid logo are enough for some apps", async () => {
  const result = await check(dmarc("p=reject"));
  assert.deepEqual(result.blocks, []);
  assert.match(result.findings[0].text, /no certificate/);
});

test("the DMARC policy decides", async () => {
  assert.match((await check(dmarc("p=none"))).blocks[0], /policy is none/);
  assert.match((await check(dmarc("p=reject; sp=none"))).blocks[0], /sp=none/);
  assert.match((await check(dmarc("p=quarantine; pct=20"))).blocks[0], /only 20%/);
  assert.match((await check({ "TXT default._bimi.example.com": [RECORD] })).blocks[0], /no valid DMARC/);
});

test("checks the logo file", async () => {
  assert.match((await check(dmarc("p=reject"), site("<html></html>"))).blocks[0], /not an SVG/);
  assert.match((await check(dmarc("p=reject"), site("", 404))).blocks[0], /status 404/);
  assert.equal(checkLogo("<svg><title>x</title></svg>", 100).length, 1);
  assert.equal(checkLogo(LOGO, 40_000)[0].blocks, false);
  const unreachable = async () => { throw new Error("down"); };
  assert.deepEqual((await check(dmarc("p=reject"), unreachable)).blocks, []);
});

test("inherits, declines and is missing", async () => {
  assert.equal((await check(dmarc("p=reject"), site(), "news.example.com")).inheritedFrom, "example.com");
  const status = async (record?: string) => (await checkBimi("example.com", askCloudflare(fakeDns(record ? { "TXT default._bimi.example.com": [record] } : {})), site())).status;
  assert.equal(await status('"v=BIMI1; l=; a=;"'), "declined");
  assert.equal(await status(), "missing");
  assert.equal(await status('"v=bimi1; l=https://example.com/x.svg"'), "missing");
});

test("a damaged certificate blocks", () => {
  assert.match(checkCertificate("-----BEGIN CERTIFICATE-----", "example.com").findings[0].text, /cannot be read/);
});
