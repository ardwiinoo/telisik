import assert from "node:assert/strict";
import { test } from "node:test";
import { askService } from "./service";

const reply = (body: string, status = 200) => (async () => new Response(body, { status })) as unknown as typeof fetch;
const ask = (fetcher: typeof fetch, options = {}) => askService("https://service.test", { service: "Demo", ...options }, fetcher);

test("returns JSON, also for expected errors", async () => {
  assert.deepEqual(await ask(reply('{"a":1}')), { status: 200, body: { a: 1 } });
  assert.deepEqual(await ask(reply("", 404), { expect: [404] }), { status: 404, body: null });
});

test("names the cause of a failure", async () => {
  await assert.rejects(ask(reply("", 500)), { code: "upstream_error" });
  await assert.rejects(ask(reply("<html>")), { code: "upstream_error" });
  await assert.rejects(ask(reply("", 429)), { code: "upstream_rate_limited" });
  await assert.rejects(ask(reply("", 429), { quotaMessage: "Come back tomorrow." }), { message: "Come back tomorrow." });
  await assert.rejects(ask(reply('{"error":"bad key abc"}', 401)), { code: "upstream_denied", message: /problem on our side/ });
  await assert.rejects(ask(reply("x".repeat(100)), { maxBytes: 10 }), { code: "upstream_too_large" });
  await assert.rejects(ask((async () => { throw new Error("offline"); }) as typeof fetch), { code: "upstream_error" });
});

test("gives up at the time limit", async () => {
  const hang = ((_: string, { signal }: RequestInit) =>
    new Promise((_resolve, reject) => {
      const keepAlive = setTimeout(() => {}, 5_000);
      signal!.addEventListener("abort", () => {
        clearTimeout(keepAlive);
        reject(signal!.reason);
      });
    })) as unknown as typeof fetch;
  await assert.rejects(ask(hang, { timeoutMs: 30 }), { code: "upstream_timeout" });
});
