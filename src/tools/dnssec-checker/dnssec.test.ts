import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeDns } from "@/tools/dns-lookup/fake-dns";
import { checkDnssec, readKey, readLink } from "./dnssec";

// Real records of pandi.id, read on 2026-12-24.
const KSK = "257 3 15 78ubXcFccOhtNbeEs9aTET/ammShUW1usZDrf97gWdY=";
const ZSK = "256 3 15 Wc6AYYUNR/LNX32imuDob5uCgpaAlBLTNU9xfVCIbxM=";
const DS = "60391 15 2 b314b72fe0b2e8a2adf96d7db6a4a8e15a0969f80f52d2d2822ba4132b898207";
const SOA = ["ns1.example.com. admin.example.com. 1 2 3 4 5"];

async function status(zone: Parameters<typeof fakeDns>[0], options?: Parameters<typeof fakeDns>[1]) {
  return (await checkDnssec("pandi.id", fakeDns({ "SOA pandi.id": SOA, ...zone }, options))).status;
}

test("computes the key tag that the registry uses", () => {
  assert.deepEqual(readKey(KSK), { tag: 60391, algorithm: "Ed25519", role: "signs the keys", isOutdated: false });
  assert.equal(readLink(DS, [readKey(KSK)!])!.hasKey, true);
  assert.equal(readLink(DS, [readKey(ZSK)!])!.hasKey, false);
});

test("marks outdated algorithms and skips damaged records", () => {
  assert.equal(readLink("1 13 1 ABCD", [])!.isOutdated, true);
  assert.equal(readKey("257 3 5 AAAA")!.isOutdated, true);
  assert.equal(readKey("nonsense"), null);
});

test("tells the states apart", async () => {
  const signed = { "DNSKEY pandi.id": [KSK, ZSK], "DS pandi.id": [DS] };
  assert.equal(await status(signed, { validated: ["pandi.id"] }), "valid");
  assert.equal(await status(signed), "unclear");
  assert.equal(await status(signed, { refusedUnlessSkipped: true }), "broken");
  assert.equal(await status({}), "unsigned");
  assert.equal(await status({ "DNSKEY pandi.id": [KSK] }), "unlinked");
  assert.equal(await status({ "SOA pandi.id": "missing" }), "not_found");
});

test("a failed lookup is never called unsigned", async () => {
  await assert.rejects(status({ "DS pandi.id": "failed" }), { code: "upstream_error" });
  await assert.rejects(status({ "SOA pandi.id": "refused" }), { code: "dns_broken" });
});
