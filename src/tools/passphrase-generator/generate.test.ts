import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePassphrase, loadWords, randomIndex, strengthBits, type Options } from "./generate";

const OPTIONS: Options = { words: 6, separator: "-", capitals: false, digit: false };

test("the lists have only plain words, each once", async () => {
  for (const [language, least] of [["en", 7_776], ["id", 4_000]] as const) {
    const list = await loadWords(language);
    assert.ok(list.length >= least, `${language} ${list.length}`);
    assert.equal(new Set(list).size, list.length);
    assert.ok(list.every((word) => /^[a-z-]{3,}$/.test(word)));
  }
});

test("follows the options", async () => {
  const list = await loadWords("id");
  const plain = generatePassphrase(list, OPTIONS).split("-");
  assert.equal(plain.length, 6);
  assert.ok(plain.every((word) => list.includes(word)));
  assert.match(generatePassphrase(list, { ...OPTIONS, words: 4, separator: " ", capitals: true, digit: true }), /^(?=[^\d]*\d[^\d]*$)[A-Z][a-z]+\d?( [A-Z][a-z]+\d?){3}$/);
});

test("the strength comes from the size of the list", () => {
  assert.equal(strengthBits(7_776, OPTIONS), 77);
  assert.equal(strengthBits(4_096, { ...OPTIONS, words: 5 }), 60);
  assert.equal(strengthBits(4_096, { ...OPTIONS, words: 5, digit: true }), 65);
});

test("draws evenly", () => {
  const counts = new Array(7).fill(0);
  for (let i = 0; i < 70_000; i++) counts[randomIndex(7)]++;
  assert.ok(counts.every((count) => Math.abs(count - 10_000) < 600), counts.join(" "));
});
