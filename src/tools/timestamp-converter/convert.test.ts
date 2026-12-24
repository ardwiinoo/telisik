import assert from "node:assert/strict";
import { test } from "node:test";
import { convertTime } from "./convert";

const rows = (text: string, now?: number) => Object.fromEntries(convertTime(text, now).rows!.map(({ label, value }) => [label, value]));
const iso = (text: string) => rows(text)["ISO 8601"];

test("recognises the unit by the number of digits", () => {
  for (const [text, unit] of [["1766534400", "seconds"], ["1766534400000", "milliseconds"], ["1766534400000000", "microseconds"], ["1766534400000000000", "nanoseconds"]]) {
    assert.equal(iso(text), "2025-12-24T00:00:00.000Z", text);
    assert.equal(rows(text)["Read as"], `Unix time in ${unit}`);
  }
  assert.equal(iso("0"), "1970-01-01T00:00:00.000Z");
  assert.equal(iso("-1.5"), "1969-12-31T23:59:58.500Z");
});

test("shows UTC and Jakarta time", () => {
  const { UTC, "Jakarta (WIB)": jakarta } = rows("2026-12-24T20:30:00Z");
  assert.match(UTC, /Thu.*24 Dec 2026.*20:30:00/);
  assert.match(jakarta, /Fri.*25 Dec 2026.*03:30:00/);
});

test("reads time zones", () => {
  assert.equal(iso("2026-12-24 10:00 WIB"), "2026-12-24T03:00:00.000Z");
  assert.equal(iso("2026-12-24T10:00:00.250-05:30"), "2026-12-24T15:30:00.250Z");
  assert.equal(iso("Thu, 24 Dec 2026 10:00:00 +0700"), "2026-12-24T03:00:00.000Z");
  assert.equal(iso("2026-12-24 10:00"), new Date(2026, 11, 24, 10).toISOString());
});

test("refuses dates that do not exist or are ambiguous", () => {
  for (const text of ["2026-02-30", "2026-13-01", "2026-01-01 24:30", "2026-02-29"]) assert.throws(() => rows(text), /does not exist/, text);
  assert.throws(() => rows("04/05/2026"), /two ways/);
  for (const text of ["hello", "123456789012345678901", "tomorrow"]) assert.throws(() => rows(text), Error, text);
  assert.doesNotThrow(() => rows("2028-02-29"));
});

test("compares with now", () => {
  const now = Date.UTC(2026, 11, 24);
  assert.equal(rows("2026-12-21T00:00Z", now)["Compared to now"], "3 days ago");
  assert.equal(rows("2026-12-24T02:00Z", now)["Compared to now"], "in 2 hours");
});
