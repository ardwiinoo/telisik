import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePassword, MAX_LENGTH, MIN_LENGTH, SETS, strengthBits, type SetName } from "./generate";

const all = Object.keys(SETS) as SetName[];
const has = (password: string, set: SetName) => [...password].some((c) => SETS[set].includes(c));

test("respects length and contains exactly the chosen sets", () => {
  for (const length of [MIN_LENGTH, 20, MAX_LENGTH]) {
    for (let i = 0; i < 200; i++) {
      const password = generatePassword({ length, sets: ["lowercase", "digits"], avoidLookalikes: false });
      assert.equal(password.length, length);
      assert.deepEqual(all.filter((set) => has(password, set)), ["lowercase", "digits"]);
    }
  }
});

test("leaves out lookalikes", () => {
  for (let i = 0; i < 500; i++)
    assert.doesNotMatch(generatePassword({ length: 64, sets: all, avoidLookalikes: true }), /[l1IO0]/);
});

test("spreads characters evenly", () => {
  const counts = new Map<string, number>();
  const draws = 2_000;
  for (let i = 0; i < draws; i++)
    for (const c of generatePassword({ length: 50, sets: ["digits"], avoidLookalikes: false }))
      counts.set(c, (counts.get(c) ?? 0) + 1);
  const expected = (draws * 50) / 10;
  // The spread of a fair draw is about 95, so 600 only trips on real bias.
  for (const count of counts.values()) assert.ok(Math.abs(count - expected) < 600, String(count));
  assert.equal(counts.size, 10);
});

test("strength follows length and alphabet", () => {
  assert.equal(strengthBits({ length: 20, sets: ["digits"], avoidLookalikes: false }), 66);
  assert.throws(() => generatePassword({ length: 20, sets: [], avoidLookalikes: false }));
});
