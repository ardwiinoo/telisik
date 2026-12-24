import assert from "node:assert/strict";
import { test } from "node:test";
import { judgeHeaders } from "./judge";
import type { HeadersResult, Rating } from "./types";

const judge = (ratings: Rating[], { status = 200, problems = [] }: { status?: number; problems?: HeadersResult["cookies"]["problems"] } = {}) =>
  judgeHeaders({ checks: ratings.map((rating, index) => ({ name: `Check ${index}`, rating, value: null, advice: "" })), cookies: { total: 2, problems }, status });

test("needs a look when anything is missing", () => {
  assert.equal(judge(["good", "good"]).level, "safe");
  const open = judge(["good", "weak", "missing"], { problems: [{ name: "a", missing: ["Secure"] }] });
  assert.deepEqual([open.level, open.title, open.reasons], ["caution", "1 of 3 protections are good", ["Check 1: weak", "Check 2: missing", "1 of 2 cookies lacks a protection"]]);
});
test("an error page proves nothing good", () => assert.equal(judge(["good"], { status: 403 }).level, "caution"));
