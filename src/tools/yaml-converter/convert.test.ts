import assert from "node:assert/strict";
import { test } from "node:test";
import { jsonToYaml, tidyYaml, yamlToJson } from "./convert";

const json = (text: string) => JSON.parse(yamlToJson(text).values![0].value);

test("converts YAML to JSON", () => {
  assert.deepEqual(json("name: Budi\nage: 30\ntags: [a, b]\nnested:\n  yes: no\n"), { name: "Budi", age: 30, tags: ["a", "b"], nested: { yes: "no" } });
});

test("keeps long numbers and the order of keys in both directions", () => {
  const yaml = "b: 12345678901234567890\n\"2\": x\n\"1\": y\n";
  const text = yamlToJson(yaml).values![0].value;
  assert.equal(text, '{\n  "b": 12345678901234567890,\n  "2": "x",\n  "1": "y"\n}');
  assert.equal(jsonToYaml(text).values![0].value, yaml);
});

test("quotes text that would change its meaning", () => {
  const data = { a: "true", b: "123", c: "null", d: "a: b", e: "multi\nline", f: "", g: "- x" };
  assert.deepEqual(json(jsonToYaml(JSON.stringify(data)).values![0].value), data);
});

test("turns several documents into a list", () => {
  assert.deepEqual(json("a: 1\n---\nb: 2\n"), [{ a: 1 }, { b: 2 }]);
  assert.match(yamlToJson("a: 1\n---\nb: 2\n").notice!.text!, /2 documents/);
  assert.match(yamlToJson("a: .inf").notice!.text!, /Infinity/);
});

test("tidies and keeps comments and documents", () => {
  assert.equal(tidyYaml("# top\na:   1\nb:\n      - x # note\n      - y\n").values![0].value, "# top\na: 1\nb:\n  - x # note\n  - y\n");
  const several = tidyYaml("a: 1\n---\nb:   2\n").values![0].value;
  assert.deepEqual(json(several), [{ a: 1 }, { b: 2 }]);
});

test("refuses an alias bomb quickly", () => {
  const lines = ["a0: &a0 [x, x, x, x, x, x, x, x, x, x]"];
  for (let i = 1; i < 10; i++) lines.push(`a${i}: &a${i} [${Array(10).fill(`*a${i - 1}`).join(", ")}]`);
  const start = performance.now();
  for (const run of [yamlToJson, tidyYaml]) assert.throws(() => run(lines.join("\n")), /aliases/);
  assert.ok(performance.now() - start < 2_000);
});

test("explains mistakes with their place", () => {
  assert.throws(() => yamlToJson("a: 1\nb: [1, 2\nc: 3"), { message: /line \d, column \d+/ });
  assert.throws(() => yamlToJson("a: 1\na: 2"), { message: /line 2, column 1/ });
  assert.throws(() => jsonToYaml("{a: 1}"), /double quotes|a key/);
});
