import assert from "node:assert/strict";
import { test } from "node:test";
import { judgeHash } from "./judge";

const base = { hash: "a", checkedAt: "" };
const level = (flagged: number, engines = 70) => judgeHash({ ...base, status: "known", sha256: "a", flagged, engines, threat: null, type: null, analysedAt: null }).level;

test("judges by the number of engines", () => {
  assert.deepEqual([0, 1, 2, 3, 60].map((flagged) => level(flagged)), ["safe", "caution", "caution", "danger", "danger"]);
});
test("no opinion and an unknown file are not good news", () => {
  assert.equal(level(0, 0), "failed");
  assert.equal(judgeHash({ ...base, status: "unknown" }).level, "caution");
});
