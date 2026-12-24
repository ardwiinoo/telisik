import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { hashFile, MAX_FILE_BYTES } from "./hash-file";
import { parseHash } from "./types";
import { checkHash } from "./virustotal";

const EICAR = "275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f";
const reply = (status: number, body: unknown) => mock.fn<typeof fetch>(async () => Response.json(body, { status }));
// Fields as documented at docs.virustotal.com/reference/files.
const attributes = {
  sha256: EICAR,
  last_analysis_stats: { malicious: 58, suspicious: 2, undetected: 10, harmless: 0, timeout: 1, failure: 1, "type-unsupported": 5, "confirmed-timeout": 0 },
  last_analysis_date: 1_766_500_000,
  type_description: "Powershell",
  popular_threat_classification: { suggested_threat_label: "virus.eicar/test" },
};

test("hashes a file, and refuses one that is too large without reading it", async () => {
  assert.equal(await hashFile(new Blob([])), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  assert.equal(await hashFile(new Blob(["abc"])), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  await assert.rejects(hashFile({ size: MAX_FILE_BYTES + 1 } as Blob), { code: "too_large" });
});

test("accepts the three kinds of hash", () => {
  for (const length of [32, 40, 64]) assert.equal(parseHash(` ${"A".repeat(length)} `), "a".repeat(length));
  for (const bad of ["", "abc", "g".repeat(64), "a".repeat(63)]) assert.equal(parseHash(bad), null);
});

test("counts only engines that gave an opinion", async () => {
  const fetcher = reply(200, { data: { attributes } });
  const result = await checkHash(EICAR, "secret-key", fetcher);
  assert.ok(result.status === "known");
  assert.equal(result.flagged, 60);
  assert.equal(result.engines, 70);
  assert.equal(result.threat, "virus.eicar/test");
  const [url, init] = fetcher.mock.calls[0].arguments;
  assert.equal(url, `https://www.virustotal.com/api/v3/files/${EICAR}`);
  assert.equal(new Headers(init!.headers).get("x-apikey"), "secret-key");
});

test("unknown, quota and rejected key are three different answers", async () => {
  assert.equal((await checkHash(EICAR, "k", reply(404, { error: { code: "NotFoundError" } }))).status, "unknown");
  await assert.rejects(checkHash(EICAR, "k", reply(429, {})), { code: "upstream_rate_limited" });
  await assert.rejects(checkHash(EICAR, "k", reply(401, {})), { code: "upstream_denied" });
});
