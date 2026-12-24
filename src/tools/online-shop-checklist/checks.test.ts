import assert from "node:assert/strict";
import { test } from "node:test";
import { findTool } from "@/tools/registry";
import { adviceFor, asText, CHECKS, type Answer } from "./checks";

const levelFor = (answers: Record<string, Answer>) => adviceFor(new Map(Object.entries(answers))).level;
const titleFor = (answers: Record<string, Answer>) => adviceFor(new Map(Object.entries(answers))).title;

test("sums the answers up", () => {
  assert.equal(titleFor({}), "Not checked yet");
  assert.equal(titleFor({ price: "fine" }), "Nothing wrong so far");
  assert.equal(titleFor({ price: "wrong" }), "Be careful");
  assert.equal(titleFor({ price: "wrong", age: "wrong" }), "Better not pay");
  assert.equal(titleFor({ account: "wrong", price: "fine" }), "Do not pay");
  assert.equal(titleFor(Object.fromEntries(CHECKS.map(({ id }) => [id, "fine"]))), "Nothing wrong found");
});

test("only a complete checklist is without signs of danger", () => {
  const all = Object.fromEntries(CHECKS.map(({ id }) => [id, "fine"] as const));
  assert.equal(levelFor(all), "safe");
  assert.equal(levelFor({}), "neutral");
  assert.equal(levelFor({ price: "fine" }), "caution");
  assert.equal(levelFor({ ...all, price: "wrong", age: "wrong" }), "caution");
  for (const { id, isSerious } of CHECKS) assert.equal(levelFor({ ...all, [id]: "wrong" }), isSerious ? "danger" : "caution", id);
});

test("links go to tools that exist or to https", () => {
  for (const { href } of CHECKS.flatMap(({ links = [] }) => links)) assert.ok(href.startsWith("/tools/") ? findTool(href.slice(7))?.available : href.startsWith("https://"), href);
});

test("copies as text", () => assert.match(asText(new Map([["price", "wrong"]])), /^Be careful\n\n\[not checked\] The bank[\s\S]*\[WRONG\] The price/));
