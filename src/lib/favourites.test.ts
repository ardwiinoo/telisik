import assert from "node:assert/strict";
import { test } from "node:test";
import { parseFavourites } from "./favourites";

test("reads a list of names once each", () => {
  assert.deepEqual(parseFavourites('["whois","base64","whois"]'), ["whois", "base64"]);
});

test("ignores anything unexpected", () => {
  for (const text of ["", "{", "null", '{"a":1}', "3"]) assert.deepEqual(parseFavourites(text), [], text);
  assert.deepEqual(parseFavourites('["whois",3,null]'), ["whois"]);
});
