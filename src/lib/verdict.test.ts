import assert from "node:assert/strict";
import { test } from "node:test";
import { judgeSigns, type Sign, type Strength } from "./signs";
import { failedCheck, LEVEL_LABELS, levelFrom, LEVELS } from "./verdict";

test("the worst finding decides", () => {
  assert.equal(levelFrom({}), "safe");
  assert.equal(levelFrom({ caution: true }), "caution");
  assert.equal(levelFrom({ danger: true, caution: true }), "danger");
});

test("a failed check is never good news", () => assert.equal(failedCheck("Down").level, "failed"));
test("every level has its own label", () => assert.equal(new Set(LEVELS.map((level) => LEVEL_LABELS[level])).size, LEVELS.length));

const signs = (...strengths: Strength[]): Sign[] => strengths.map((strength, index) => ({ id: String(index), strength, title: `${strength} ${index}`, detail: "", quotes: [] }));
const ADVICE = { high: "h", medium: "m", low: "l" };
test("rates signs as agreed", () => {
  const level = (...strengths: Strength[]) => judgeSigns(signs(...strengths), ADVICE).level;
  assert.equal(level("strong"), "danger");
  assert.equal(level("medium", "medium"), "danger");
  assert.equal(level("medium"), "caution");
  assert.equal(level("weak", "weak", "weak"), "caution");
  assert.equal(level("weak", "weak"), "safe");
  assert.equal(level(), "safe");
});

test("a lookup that failed takes the good result away, and hides no bad one", () => {
  assert.equal(judgeSigns([], ADVICE, ["x"]).level, "caution");
  const bad = judgeSigns(signs("weak", "medium", "strong", "weak", "weak"), ADVICE, ["x"]);
  assert.deepEqual([bad.level, bad.reasons], ["danger", ["strong 2", "medium 1", "weak 0", "weak 3", "1 more below", "x"]]);
});
