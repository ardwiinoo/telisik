import assert from "node:assert/strict";
import { test } from "node:test";
import { exactAge } from "./age";

const now = new Date("2026-12-24T12:00:00Z");
const cases: [string, string][] = [
  ["2023-10-20T00:00:00Z", "3 years, 2 months"],
  ["2026-12-12T00:00:00Z", "12 days"],
  ["2026-12-24T06:00:00Z", "Less than a day"],
  ["2025-12-24T12:00:00Z", "1 year"],
  ["2025-12-24T13:00:00Z", "11 months, 29 days"],
  ["2026-10-31T00:00:00Z", "1 month, 24 days"],
];
for (const [from, expected] of cases) test(`${from} is ${expected}`, () => assert.equal(exactAge(from, now), expected));

test("the end of a long month plus a month", () => assert.equal(exactAge("2027-01-31T00:00:00Z", new Date("2027-02-28T01:00:00Z")), "1 month"));
