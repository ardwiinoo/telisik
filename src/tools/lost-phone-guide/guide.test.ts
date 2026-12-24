import assert from "node:assert/strict";
import { test } from "node:test";
import { remainingAsText, stepsFor } from "./guide";

test("only the lock step depends on the phone", () => {
  const [android, iphone] = [stepsFor("android"), stepsFor("iphone")];
  assert.notDeepEqual(android[0], iphone[0]);
  assert.deepEqual(android.slice(1), iphone.slice(1));
  assert.deepEqual(android.map((s) => s.id), ["lock", "sim", "money", "email", "whatsapp", "report"]);
});

test("copies only the steps that remain", () => {
  const text = remainingAsText(stepsFor("iphone"), new Set(["lock", "sim"]));
  assert.match(text, /^1\. Protect bank accounts/);
  assert.doesNotMatch(text, /Lock the phone|Block the SIM/);
});

test("every contact names an https source", () => {
  for (const contact of stepsFor("android").flatMap((s) => s.contacts ?? []))
    assert.match(contact.source, /^https:\/\//);
});
