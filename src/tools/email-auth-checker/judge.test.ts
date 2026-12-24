import assert from "node:assert/strict";
import { test } from "node:test";
import { judgeEmailAuth } from "./judge";
import type { Spf, Verdict } from "./types";

const good: Spf = { status: "found", records: ["v=spf1 -all"], all: "-", lookups: 0, problems: [] };
const level = (verdict: Verdict, spf: Partial<Spf> = {}) => judgeEmailAuth({ verdict, spf: { ...good, ...spf } }).level;

test("complete only with a working policy and a clean SPF record", () => {
  assert.deepEqual((["rejected", "marked", "partly", "open"] as const).map((verdict) => level(verdict)), ["safe", "safe", "caution", "caution"]);
  assert.equal(level("rejected", { status: "missing", problems: ["None"] }), "caution");
});
test("what could not be fetched never counts as good", () => {
  assert.equal(level("unknown"), "failed");
  assert.equal(level("rejected", { status: "failed" }), "caution");
});
