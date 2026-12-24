import assert from "node:assert/strict";
import { test } from "node:test";
import { detectInput } from "@/lib/detect-input";
import { TOOL_COMPONENTS } from "./components";
import { CATEGORIES, suggestTools, toolHref, TOOLS } from "./registry";

test("lists 20 tools with unique slugs", () => {
  assert.equal(TOOLS.length, 20);
  assert.equal(new Set(TOOLS.map((t) => t.slug)).size, 20);
});

test("every category has a tool", () => {
  assert.deepEqual(CATEGORIES.filter((c) => !TOOLS.some((t) => t.category === c)), []);
});

test("exactly the available tools have a component", () => {
  assert.deepEqual(
    TOOLS.filter((t) => t.available).map((t) => t.slug).sort(),
    Object.keys(TOOL_COMPONENTS).sort(),
  );
});

test("suggests DNS Lookup first for domains and for the host of a URL", () => {
  for (const input of ["example.com", "https://example.com/login?x=1"]) {
    const [first] = suggestTools(detectInput(input)!);
    assert.equal(first.tool.slug, "dns-lookup");
    assert.equal(first.input, "example.com");
  }
});

test("puts the input in the fragment", () => {
  assert.equal(toolHref("dns-lookup", "a b&c"), "/tools/dns-lookup#q=a%20b%26c");
});
