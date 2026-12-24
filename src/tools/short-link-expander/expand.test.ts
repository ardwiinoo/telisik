import assert from "node:assert/strict";
import { test } from "node:test";
import { SafeFetchError, type SafeResponse } from "@/server/safe-fetch";
import { expand } from "./expand";

const hops = [{ url: "https://short.test/a", status: 301 }, { url: "https://shop.test/", status: 200 }];

test("shows every step", async () => {
  const result = await expand("https://short.test/a", async () => ({ hops }) as SafeResponse);
  assert.deepEqual(result.steps, hops);
  assert.equal(result.failure, undefined);
});

test("keeps the steps before a failure", async () => {
  const error = new SafeFetchError(400, "blocked_address", "Private.", [hops[0]], "http://10.0.0.1/");
  const result = await expand("https://short.test/a", () => Promise.reject(error));
  assert.deepEqual(result.steps, [hops[0]]);
  assert.deepEqual(result.failure, { url: "http://10.0.0.1/", code: "blocked_address", message: "Private." });
});

test("fails when the first address cannot be opened", async () => {
  await assert.rejects(expand("https://short.test/a", () => Promise.reject(new SafeFetchError(502, "host_not_found", ""))), { code: "host_not_found" });
});
