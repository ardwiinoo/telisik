import assert from "node:assert/strict";
import { test } from "node:test";
import { loadEstimator } from "./estimate";

test("sees through common passwords and Indonesian words", async () => {
  const estimate = await loadEstimator();
  const common = estimate("P@ssw0rd1");
  assert.equal(common.title, "Weak");
  assert.match(common.parts[0].note, /a common password, for "password1"/);
  const words = estimate("rahasia2024");
  assert.equal(words.tone, "danger");
  assert.deepEqual(words.parts.map(({ note }) => note), ["an Indonesian word", "a year"]);
  assert.equal(estimate("budi1998").parts[0].note, "a name");
  assert.equal(estimate("asdfghjkl;zxc").tone, "danger");
});

test("rates random passwords and long passphrases as strong, whatever their length", async () => {
  const estimate = await loadEstimator();
  assert.equal(estimate("xK9$mQ2vLp7!wR").title, "Strong");
  assert.equal(estimate("gelombang-kursi-pedas-lampu-sepatu-awan").title, "Strong");
  assert.equal(estimate("a".repeat(5_000)).tone, "danger");
  assert.equal(estimate("x").title, "Very weak");
});
