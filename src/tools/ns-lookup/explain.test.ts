import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeDns } from "@/tools/dns-lookup/fake-dns";
import { explainNs } from "./explain";

async function ns(zone: Parameters<typeof fakeDns>[0]) {
  const report = await explainNs("example.com", fakeDns(zone));
  assert.ok(report.status === "found");
  return report;
}

test("shows the provider and addresses", async () => {
  const report = await ns({ "NS example.com": ["simone.ns.cloudflare.com.", "maciej.ns.cloudflare.com."], "A maciej.ns.cloudflare.com": ["192.0.2.1"], "A simone.ns.cloudflare.com": ["192.0.2.2"] });
  assert.equal(report.notice.title, "DNS runs at Cloudflare");
  assert.deepEqual(report.records.map(({ value, meaning }) => `${value} ${meaning}`), ["maciej.ns.cloudflare.com Cloudflare: 192.0.2.1", "simone.ns.cloudflare.com Cloudflare: 192.0.2.2"]);
  assert.deepEqual(report.remarks, []);
});

test("points out a server without address, but not after a failed lookup", async () => {
  const report = await ns({ "NS example.com": ["gone.example.", "down.example."], "A down.example": "failed" });
  assert.equal(report.notice.tone, "danger");
  assert.deepEqual(report.remarks, ["gone.example has no address, so it cannot answer. Remove it or fix its name."]);
});

test("knows hosts by their own domain", async () => {
  assert.equal((await ns({ "NS example.com": ["ns1.rumahweb.com."], "A ns1.rumahweb.com": ["192.0.2.1"] })).notice.title, "DNS runs at Rumahweb");
});

test("a subdomain has no name servers of its own", async () => {
  assert.equal((await ns({})).notice.title, "No name servers of its own");
});
