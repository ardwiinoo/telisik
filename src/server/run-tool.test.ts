import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { z } from "zod";
import { runTool } from "./run-tool";

process.env.DATABASE_URL ??= "postgresql://unused@localhost/unused";
process.env.IP_HASH_SALT ??= "s".repeat(32);

const INPUT = "secret-example.com";
const allow = async () => ({ allowed: true, retryAfterSeconds: 60 });
const log = mock.method(console, "log", () => {});
beforeEach(() => log.mock.resetCalls());

function call(options: {
  body?: string;
  consume?: Parameters<typeof runTool>[2];
  handler?: (input: { q: string }) => Promise<unknown>;
}) {
  const request = new Request("http://localhost/api", {
    method: "POST",
    body: options.body ?? JSON.stringify({ q: INPUT }),
  });
  return runTool(
    request,
    {
      slug: "demo",
      schema: z.object({ q: z.string("Enter some text.") }),
      limit: { max: 1, windowSeconds: 60 },
      handler: options.handler ?? (async ({ q }) => ({ q })),
    },
    options.consume ?? allow,
  );
}
const logged = () => log.mock.calls.map((c) => c.arguments.join(" ")).join("\n");

test("returns the handler result and logs no input", async () => {
  const response = await call({});
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { q: INPUT });
  assert.match(logged(), /^\[tool\] demo ok \d+ms$/);
});

test("400 for bad JSON and schema mismatch, without counting", async () => {
  const consume = mock.fn(allow);
  assert.equal((await call({ body: "{", consume })).status, 400);
  const response = await call({ body: "{}", consume });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.message, "Enter some text.");
  assert.equal(consume.mock.callCount(), 0);
});

test("413 for a body over the limit", async () => {
  assert.equal((await call({ body: "x".repeat(5_000) })).status, 413);
});

test("429 with Retry-After, without running the handler", async () => {
  const handler = mock.fn(async () => ({}));
  const response = await call({
    handler,
    consume: async () => ({ allowed: false, retryAfterSeconds: 20 }),
  });
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "20");
  assert.match((await response.json()).error.message, /20 seconds/);
  assert.equal(handler.mock.callCount(), 0);
});

test("shows long waits in minutes", async () => {
  const response = await call({ consume: async () => ({ allowed: false, retryAfterSeconds: 1_800 }) });
  assert.equal(response.headers.get("retry-after"), "1800");
  assert.match((await response.json()).error.message, /in 30 minutes/);
});

test("503 when the limit cannot be counted, without running the handler", async () => {
  const handler = mock.fn(async () => ({}));
  const response = await call({ handler, consume: () => Promise.reject(new Error("db down")) });
  assert.equal(response.status, 503);
  assert.equal(handler.mock.callCount(), 0);
});

test("500 for unexpected errors, leaking the message to neither user nor log", async () => {
  const response = await call({ handler: () => Promise.reject(new Error(`failed: ${INPUT}`)) });
  assert.equal(response.status, 500);
  assert.doesNotMatch(await response.text(), new RegExp(INPUT));
  assert.match(logged(), /demo internal/);
  assert.doesNotMatch(logged(), new RegExp(INPUT));
});
