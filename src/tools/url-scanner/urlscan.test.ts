import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { ToolError } from "@/lib/tool-error";
import { scan } from "./scan";
import { readScan, startScan } from "./urlscan";

const ID = "0e37e828-a9d9-45c0-ac50-1ca579b86c72";
const reply = (status: number, body: unknown) => mock.fn<typeof fetch>(async () => Response.json(body, { status }));
// Fields as documented at urlscan.io/docs/result.
const result = {
  page: { url: "https://evil.test/login", title: "Sign in", status: "200", server: "nginx", ip: "192.0.2.1", country: "ID" },
  task: { screenshotURL: `https://urlscan.io/screenshots/${ID}.png` },
  verdicts: { overall: { score: 100, malicious: true, brands: ["demo-bank"], categories: ["phishing"], hasVerdicts: true } },
};

test("every scan is unlisted, with the key in a header", async () => {
  const fetcher = reply(200, { uuid: ID });
  assert.deepEqual(await startScan("https://example.com/", "secret-key", fetcher), { scanId: ID });
  const [url, init] = fetcher.mock.calls[0].arguments;
  assert.equal(url, "https://urlscan.io/api/v1/scan");
  assert.deepEqual(JSON.parse(init!.body as string), { url: "https://example.com/", visibility: "unlisted" });
  assert.equal(new Headers(init!.headers).get("api-key"), "secret-key");
});

test("explains refused links and used up quota", async () => {
  await assert.rejects(startScan("https://x.test/", "k", reply(400, { message: "DNS Error" })), { code: "scan_refused" });
  await assert.rejects(startScan("https://x.test/", "k", reply(429, {})), { code: "upstream_rate_limited", message: /quota/ });
  await assert.rejects(startScan("https://x.test/", "k", reply(200, {})), { code: "upstream_error" });
});

test("reads a finished scan and keeps waiting for an unfinished one", async () => {
  const done = await readScan(ID, "k", reply(200, result));
  assert.ok(done.status === "done");
  assert.equal(done.report.malicious, true);
  assert.deepEqual(done.report.brands, ["demo-bank"]);
  assert.equal(done.report.screenshotUrl, result.task.screenshotURL);
  assert.deepEqual(await readScan(ID, "k", reply(404, {})), { status: "pending" });
  const odd = await readScan(ID, "k", reply(200, { ...result, page: { url: "https://a.test/" }, task: { screenshotURL: "javascript:alert(1)" } }));
  assert.ok(odd.status === "done" && odd.report.title === null && odd.report.screenshotUrl === null);
});

test("asks until the scan is done, through passing failures, and gives up in the end", async () => {
  const answers: unknown[] = [{ scanId: ID }, { status: "pending" }, new ToolError(502, "upstream_error", ""), { status: "done", report: result }];
  const call = mock.fn(async () => {
    const next = answers.shift();
    if (next instanceof Error) throw next;
    return next;
  });
  const waits: number[] = [];
  const pause = async (ms: number) => void waits.push(ms);
  const { signal } = new AbortController();
  assert.equal((await scan("https://a.test/", signal, call as never, pause)).status, "done");
  assert.deepEqual(waits, [10_000, 3_000, 3_000]);

  const slow = await scan("https://a.test/", signal, (async (slug: string) => (slug === "url-scanner" ? { scanId: ID } : { status: "pending" })) as never, pause);
  assert.equal(slow.status, "slow");
  assert.equal(slow.reportUrl, `https://urlscan.io/result/${ID}/`);
});
