import assert from "node:assert/strict";
import { test } from "node:test";
import { findMatches, MAX_MATCHES, readPattern } from "./match";

const find = (pattern: string, text: string) => {
  const answer = findMatches(pattern, text);
  assert.ok("matches" in answer);
  return answer;
};

test("reads flags only when the pattern stands between slashes", () => {
  assert.deepEqual(readPattern("/a\\/b/im"), { source: "a\\/b", flags: "img" });
  assert.deepEqual(readPattern("a/b"), { source: "a/b", flags: "g" });
  assert.deepEqual(readPattern("//"), { source: "//", flags: "g" });
});

test("lists matches with position and groups", () => {
  assert.deepEqual(find("(\\d+)-(?<month>\\d+)(x)?", "a 12-05 b 7-1").matches, [
    { text: "12-05", position: 2, groups: [{ name: "1", value: "12" }, { name: "2", value: "05" }, { name: "3", value: null }, { name: "month", value: "05" }] },
    { text: "7-1", position: 10, groups: [{ name: "1", value: "7" }, { name: "2", value: "1" }, { name: "3", value: null }, { name: "month", value: "1" }] },
  ]);
  assert.equal(find("/A/i", "aAa").matches.length, 3);
});

test("ends with patterns that match nothing", () => {
  assert.equal(find("x*", "abc").matches.length, 4);
  const many = find("", "a".repeat(MAX_MATCHES + 5));
  assert.deepEqual([many.matches.length, many.isCut], [MAX_MATCHES, true]);
});

test("explains a wrong pattern", () => {
  const answer = findMatches("(", "x");
  assert.ok("error" in answer && /Unterminated group/.test(answer.error));
});
