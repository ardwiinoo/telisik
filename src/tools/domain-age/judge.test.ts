import assert from "node:assert/strict";
import { test } from "node:test";
import type { WhoisResult } from "@/tools/whois/types";
import { judgeAge } from "./judge";

const now = new Date("2026-12-24T12:00:00Z");
const base = { domain: "a.test", checkedAt: "" };
const age = (registeredAt: string | null) =>
  judgeAge({ ...base, status: "found", registration: { registrar: null, registeredAt, expiresAt: null, changedAt: null, states: [], nameservers: [], dnssec: null } } satisfies WhoisResult, now);

test("judges by age", () => {
  const cases = { "2026-12-24T01:00:00Z": "danger", "2026-11-25T00:00:00Z": "danger", "2026-11-24T00:00:00Z": "caution", "2025-12-25T00:00:00Z": "caution", "2025-12-24T00:00:00Z": "safe", "1997-09-15T00:00:00Z": "safe" };
  for (const [date, level] of Object.entries(cases)) assert.equal(age(date).level, level, date);
  assert.equal(age("2023-10-20T00:00:00Z").title, "3 years, 2 months old");
});
test("an unknown age is no good news", () => {
  for (const result of [age(null), age("2027-01-01T00:00:00Z"), judgeAge({ ...base, status: "no_rdap", ending: "xx" })]) assert.equal(result.level, "failed");
  assert.equal(judgeAge({ ...base, status: "not_registered" }).level, "neutral");
});
