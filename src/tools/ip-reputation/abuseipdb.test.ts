import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { checkReputation } from "./abuseipdb";
import { judgeReputation } from "./judge";

// Shortened from the documentation, with the fields of a real answer.
const data = {
  ipAddress: "192.0.2.1", isPublic: true, ipVersion: 4, isWhitelisted: null, abuseConfidenceScore: 80, countryCode: "ID", usageType: "Data Center/Web Hosting/Transit",
  isp: "Demo Net", domain: "demo.test", hostnames: [], isTor: false, totalReports: 120, numDistinctUsers: 40, lastReportedAt: "2026-12-20T20:55:14+00:00",
};
const reply = (status: number, body: unknown) => mock.fn<typeof fetch>(async () => Response.json(body, { status }));

test("asks for 90 days with the key in a header", async () => {
  const fetcher = reply(200, { data });
  const result = await checkReputation("2001:4860::1", "secret-key", fetcher);
  const [url, init] = fetcher.mock.calls[0].arguments;
  assert.equal(String(url), "https://api.abuseipdb.com/api/v2/check?ipAddress=2001%3A4860%3A%3A1&maxAgeInDays=90");
  assert.equal(new Headers(init!.headers).get("key"), "secret-key");
  assert.equal(result.score, 80);
  assert.equal(result.reports, 120);
  assert.equal(result.provider, "Demo Net");
});

test("explains a used up quota and a rejected key without showing it", async () => {
  await assert.rejects(checkReputation("192.0.2.1", "k", reply(429, {})), { code: "upstream_rate_limited", message: /midnight UTC/ });
  await assert.rejects(checkReputation("192.0.2.1", "secret-key", reply(401, { errors: [{ detail: "bad secret-key" }] })), (error: Error) => {
    assert.doesNotMatch(error.message, /secret-key/);
    return true;
  });
});

test("grades the score", () => {
  const level = (score: number, reports: number) => judgeReputation({ score, reports, reporters: 1, lastReportedAt: null }).level;
  assert.deepEqual([level(0, 0), level(0, 3), level(1, 0), level(49, 9), level(50, 9), level(100, 120)], ["safe", "caution", "caution", "caution", "danger", "danger"]);
});
