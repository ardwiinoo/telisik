import assert from "node:assert/strict";
import { test } from "node:test";
import { toggled } from "./favourites";
import { withNewest } from "./recent-tools";
import { parseList } from "./stored-list";

test("reads a list of names once each", () => {
  assert.deepEqual(parseList('["whois","base64","whois"]'), ["whois", "base64"]);
});

test("ignores anything unexpected", () => {
  for (const text of ["", "{", "null", '{"a":1}', "3"]) assert.deepEqual(parseList(text), [], text);
  assert.deepEqual(parseList('["whois",3,null]'), ["whois"]);
});

test("adds and removes a favourite", () => {
  assert.deepEqual(toggled(["whois"], "base64"), ["whois", "base64"]);
  assert.deepEqual(toggled(["whois", "base64"], "whois"), ["base64"]);
});

test("keeps the last five tools, the newest first", () => {
  assert.deepEqual(withNewest(["a", "b", "c", "d", "e"], "f"), ["f", "a", "b", "c", "d"]);
  assert.deepEqual(withNewest(["a", "b", "c"], "c"), ["c", "a", "b"]);
});
