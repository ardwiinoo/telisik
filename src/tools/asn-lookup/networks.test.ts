import assert from "node:assert/strict";
import { test } from "node:test";
import { parseNetwork } from "@/lib/asn";
import { fakeDns } from "@/tools/dns-lookup/fake-dns";
import { lookUpNetwork } from "./networks";

const GOOGLE = { "TXT AS15169.asn.cymru.com": ['"15169 | US | arin | 2000-03-30 | GOOGLE - Google LLC, US"'] };
const row = (report: Awaited<ReturnType<typeof lookUpNetwork>>, label: string) => report.rows!.find((item) => item.label === label)?.value;
/** DNS answers from the zone, RIPEstat with these blocks. */
const web = (zone: Parameters<typeof fakeDns>[0], prefixes: string[] | null) =>
  ((url: string) => (url.includes("stat.ripe.net") ? Promise.resolve(prefixes ? Response.json({ data: { prefixes: prefixes.map((prefix) => ({ prefix })) } }) : new Response("", { status: 500 })) : fakeDns(zone)(url))) as typeof fetch;

test("reads addresses and numbers", () => {
  assert.deepEqual(["AS15169", "asn 15169", "15169", "8.8.8.8", "2001:4860::1"].map(parseNetwork), ["AS15169", "AS15169", "AS15169", "8.8.8.8", "2001:4860::1"]);
  for (const wrong of ["", "AS0", "AS4294967296", "google", "8.8.8"]) assert.equal(parseNetwork(wrong), null, wrong);
});

test("finds the network of an address, from the smallest block", async () => {
  const report = await lookUpNetwork("8.8.8.8", fakeDns({ ...GOOGLE, "TXT 8.8.8.8.origin.asn.cymru.com": ['"3356 | 8.0.0.0/9 | US | arin | 1992-12-01"', '"15169 | 8.8.8.0/24 | US | arin | 2023-12-28"'] }));
  assert.equal(report.notice.title, "GOOGLE - Google LLC (AS15169)");
  assert.equal(row(report, "Block"), "8.8.8.0/24");
  assert.equal(row(report, "Registered in"), "United States");
});

test("asks for IPv6 in its own way, and names several networks", async () => {
  const name = `TXT 8.8.8.8${".0".repeat(16)}.0.6.8.4.0.6.8.4.1.0.0.2.origin6.asn.cymru.com` as const;
  const report = await lookUpNetwork("2001:4860:4860::8888", fakeDns({ ...GOOGLE, [name]: ['"15169 64500 | 2001:4860::/32 | US | arin | 2005-03-14"'] }));
  assert.match(report.remarks![0], /AS15169 \(GOOGLE - Google LLC\), AS64500\./);
});

test("an unused address is an answer", async () => {
  assert.equal((await lookUpNetwork("192.0.2.1", fakeDns({ "TXT 1.2.0.192.origin.asn.cymru.com": "missing" }))).notice.title, "No network announces this address");
  assert.equal((await lookUpNetwork("AS64512", fakeDns({}))).notice.title, "A private number");
});

test("lists the blocks of a network, and keeps its name when they are not available", async () => {
  const report = await lookUpNetwork("AS15169", web(GOOGLE, ["34.0.0.0/8", "8.8.8.0/24", "2001:4860::/32"]));
  assert.equal(row(report, "Announced blocks"), "2 IPv4 blocks, 1 IPv6 block");
  assert.deepEqual(report.lists![0].items, [{ value: "8.8.8.0/24" }, { value: "34.0.0.0/8" }]);
  const partial = await lookUpNetwork("AS15169", web(GOOGLE, null));
  assert.equal(partial.notice.title, "GOOGLE - Google LLC");
  assert.equal(row(partial, "Announced blocks"), "not available right now");
});
