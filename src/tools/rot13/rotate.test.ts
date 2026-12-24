import assert from "node:assert/strict";
import { test } from "node:test";
import { rot13 } from "./rotate";

const run = (text: string) => rot13(text).values![0].value;

test("moves letters and nothing else", () => {
  assert.equal(run("Hello, Zebra 13 é!"), "Uryyb, Mroen 13 é!");
});

test("undoes itself", () => {
  const text = "The quick brown fox JUMPS over 9 lazy dogs.";
  assert.equal(run(run(text)), text);
});
