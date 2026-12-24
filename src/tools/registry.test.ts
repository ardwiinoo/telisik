import assert from "node:assert/strict";
import { test } from "node:test";
import { detectInput } from "@/lib/detect-input";
import { TOOL_COMPONENTS } from "./components";
import { ICONS } from "./icons";
import { CATEGORIES, suggestTools, toolHref, TOOLS } from "./registry";

test("slugs are unique", () => {
  assert.equal(new Set(TOOLS.map((t) => t.slug)).size, TOOLS.length);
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

test("suggests DNS Lookup first for domains", () => {
  const [first] = suggestTools(detectInput("example.com")!);
  assert.equal(first.tool.slug, "dns-lookup");
  assert.equal(first.input, "example.com");
});

test("suggests tools for the whole URL before tools for its domain", () => {
  const url = "https://example.com/login?x=1";
  const suggestions = suggestTools(detectInput(url)!);
  assert.equal(suggestions[0].input, url);
  const dns = suggestions.findIndex(({ tool }) => tool.slug === "dns-lookup");
  assert.ok(dns < 6, "visible without pressing the button");
  assert.equal(suggestions[dns].input, "example.com");
});

test("suggests narrow tools after the general ones", () => {
  const isNarrow = suggestTools(detectInput("https://example.com/")!).map(({ tool }) => Boolean(tool.narrow));
  assert.deepEqual(isNarrow, [...isNarrow].sort());
});

test("puts the input in the fragment", () => {
  assert.equal(toolHref("dns-lookup", "a b&c"), "/tools/dns-lookup#q=a%20b%26c");
});

test("every tool has an icon, and every icon a tool", () => {
  assert.deepEqual(Object.keys(ICONS).sort(), TOOLS.map(({ slug }) => slug).sort());
});
