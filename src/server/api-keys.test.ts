import assert from "node:assert/strict";
import { test } from "node:test";
import { TOOLS } from "@/tools/registry";
import { API_KEYS, notConfigured, requireApiKey } from "./api-keys";

test("lists tools whose key is missing or blank", () => {
  const source = { ABUSEIPDB_API_KEY: "abc", URLSCAN_API_KEY: " " };
  assert.deepEqual(notConfigured(source).map((t) => t.slug), ["url-scanner", "file-hash-checker"]);
  assert.equal(requireApiKey("ip-reputation", source), "abc");
  assert.throws(() => requireApiKey("url-scanner", source), { code: "not_configured", status: 503 });
});

test("the registry marks the same tools as needing a key", () => {
  assert.deepEqual(TOOLS.filter((t) => t.needsKey).map((t) => t.slug).sort(), Object.keys(API_KEYS).sort());
});
