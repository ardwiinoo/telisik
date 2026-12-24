import assert from "node:assert/strict";
import { test } from "node:test";
import { TOOLS } from "./registry";
import { searchTools } from "./search";

const slugs = (...args: Parameters<typeof searchTools>) => searchTools(...args).map((tool) => tool.slug);

test("shows everything without a query", () => {
  assert.equal(searchTools("").length, TOOLS.length);
  assert.equal(searchTools("   ").length, TOOLS.length);
});

test("matches words in any order and case", () => {
  assert.deepEqual(slugs("LOOKUP dns"), ["dns-lookup"]);
});

test("finds tools by their Indonesian name", () => {
  assert.ok(slugs("kata sandi bocor").includes("password-breach-check"));
  assert.ok(slugs("hp hilang").includes("lost-phone-guide"));
});

test("combines the query with a category", () => {
  assert.ok(slugs("email").length > slugs("email", "Email").length);
  assert.ok(searchTools("", "Domain").every((tool) => tool.category === "Domain"));
});

test("returns nothing when nothing matches", () => {
  assert.deepEqual(slugs("zzzz"), []);
});
