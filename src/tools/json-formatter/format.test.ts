import assert from "node:assert/strict";
import { test } from "node:test";
import { formatJson } from "./format";

const run = (text: string, mode: "two" | "minify" = "minify") => formatJson(text, mode).values![0].value;

test("matches JSON.stringify for ordinary data", () => {
  const data = { b: [1, 2.5, { c: [] }, {}], a: "x\n\"é\"", n: null, t: true };
  assert.equal(run(JSON.stringify(data), "two"), JSON.stringify(data, null, 2));
  assert.equal(run(JSON.stringify(data, null, 4)), JSON.stringify(data));
});

test("keeps digits, escapes and the order of keys", () => {
  const text = '{"id":12345678901234567890,"f":1.0,"e":1E5,"s":"\\u00e9","2":1,"1":2}';
  assert.equal(run(text), text);
});

test("points out repeated keys", () => {
  assert.match(formatJson('{"a":1,"b":{"x":1,"x":2}}', "two").notice!.text!, /: x$/);
});

test("names the place of a mistake", () => {
  const cases: [string, RegExp][] = [
    ["[1,]", /line 1, column 4.*comma too many/],
    ['{\n  "a": 1\n  "b": 2\n}', /line 3, column 3/],
    ["{'a':1}", /double quotes/],
    ["{a:1}", /found "a" where a key/],
    ["[1", /not complete/],
    ["[01]", /line 1, column 2/],
    ["1 2", /column 3.*the end/],
    ['"abc', /no end/],
    ["// x\n1", /no comments/],
    ["nul", /a value/],
  ];
  for (const [text, message] of cases) assert.throws(() => run(text), { message }, text);
});

test("accepts and refuses the same as JSON.parse", () => {
  for (const text of ["-0", "1e5", "1.", ".5", "+1", "-", '"\\x"', '"\t"', "[]]", "{}", "[[[]]]", '{"a":}', "NaN", "truex", '"\\ud83d"', ""]) {
    let valid = true;
    try { JSON.parse(text); } catch { valid = false; }
    if (valid) assert.doesNotThrow(() => run(text), text);
    else assert.throws(() => run(text), Error, text);
  }
});

test("handles large and deeply nested input", () => {
  assert.equal(run(JSON.stringify("\\\"a".repeat(200_000))).length, 1_000_002);
  assert.throws(() => run("[".repeat(100_000)), /levels deep/);
});
