import assert from "node:assert/strict";
import { test } from "node:test";
import { compare, diffLines } from "./diff";

const diff = (a: string, b: string) => diffLines([...a], [...b], (x, y) => x === y)!;
const marks = (a: string, b: string) => diff(a, b).map(({ kind, text }) => ({ same: " ", added: "+", removed: "-", skipped: "?" })[kind] + text).join("");

test("finds the shortest difference", () => {
  assert.equal(marks("abc", "abc"), " a b c");
  assert.equal(marks("abc", "axc"), " a-b+x c");
  assert.equal(marks("", "ab"), "+a+b");
  assert.equal(marks("ab", ""), "-a-b");
  assert.equal(diff("abcabba", "cbabac").filter(({ kind }) => kind !== "same").length, 5);
});

test("always leads from one text to the other", () => {
  let seed = 7;
  const random = (max: number) => (seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648) % max;
  for (let round = 0; round < 500; round++) {
    const make = () => Array.from({ length: random(12) }, () => "abc"[random(3)]).join("");
    const [a, b] = [make(), make()];
    const lines = diff(a, b);
    assert.equal(lines.filter(({ kind }) => kind !== "added").map(({ text }) => text).join(""), a);
    assert.equal(lines.filter(({ kind }) => kind !== "removed").map(({ text }) => text).join(""), b);
  }
});

test("hides long equal parts", () => {
  const text = Array.from({ length: 50 }, (_, i) => `line ${i}`);
  const { lines, notice } = compare(text.join("\n"), text.with(25, "new").join("\r\n"), "exact");
  assert.equal(notice!.title, "1 line added, 1 line removed");
  assert.deepEqual([lines![0].text, lines!.length, lines!.at(-1)!.text], ["22 equal lines hidden", 10, "21 equal lines hidden"]);
});

test("can ignore spaces", () => {
  assert.equal(compare("a  b\n c", "a b\nc ", "spaces").notice!.title, "The texts are equal, apart from spaces");
  assert.ok(compare("a  b", "a b", "exact").lines);
  assert.equal(compare("a", "a", "exact").notice!.title, "The texts are equal");
});

test("gives up in time on large different texts", () => {
  const make = (name: string) => Array.from({ length: 20_000 }, (_, i) => `${name}${i}`).join("\n");
  const start = performance.now();
  assert.match(compare(make("a"), make("b"), "exact").notice!.title, /too different/);
  assert.ok(performance.now() - start < 2_000);
});
