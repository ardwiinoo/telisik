import assert from "node:assert/strict";
import { test } from "node:test";
import { MESSAGES, scoreText } from "./messages";

test("has both kinds, each with explanations", () => {
  const phishing = MESSAGES.filter(({ isPhishing }) => isPhishing).length;
  assert.ok(phishing >= 4 && MESSAGES.length - phishing >= 4);
  assert.ok(MESSAGES.every(({ clues }) => clues.length >= 2));
  assert.equal(new Set(MESSAGES.map(({ id }) => id)).size, MESSAGES.length);
});

test("every address uses the reserved ending", () => {
  for (const { id, from, body } of MESSAGES) {
    const hosts = `${from} ${body}`.match(/(?<=https?:\/\/|@)[a-z0-9.-]+|\b[a-z0-9-]+\.(?:com|net|org|id)\b/g) ?? [];
    for (const host of hosts) assert.match(host, /\.example$/, id);
  }
});

test("names the score", () => assert.equal(new Set([10, 7, 3].map((right) => scoreText(right, 10))).size, 3));
