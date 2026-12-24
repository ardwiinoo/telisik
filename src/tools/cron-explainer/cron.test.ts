import assert from "node:assert/strict";
import { test } from "node:test";
import { describe, explainCron, nextRuns, parseCron } from "./cron";

const NOW = new Date("2026-12-24T10:15:30Z");
const runs = (text: string, count = 3) => nextRuns(parseCron(text), NOW, count, true).map((run) => run.toISOString().slice(0, 16));

test("describes schedules", () => {
  const cases: Record<string, string> = {
    "* * * * *": "Every minute, every day.",
    "*/5 * * * *": "Every 5 minutes, every day.",
    "30 8 * * 1-5": "At 08:30, on Monday to Friday.",
    "0 8,17 * * MON,WED": "At 08:00 and 17:00, on Monday and Wednesday.",
    "0 0 1 1 *": "At 00:00, on day 1 of the month in January.",
    "0 */6 * * *": "At 00:00, 06:00, 12:00 and 18:00, every day.",
    "15 * * * *": "At minute 15 of every hour, every day.",
    "*/10 9-17 * * *": "Every 10 minutes, in the hours 09 to 17, every day.",
    "0 0 13 * 5": "At 00:00, on day 13 of the month or on Friday.",
    "0 0 * jun-aug 7": "At 00:00, on Sunday in June to August.",
    "@weekly": "At 00:00, on Sunday.",
  };
  for (const [text, expected] of Object.entries(cases)) assert.equal(describe(parseCron(text)), expected, text);
});

test("finds the next runs", () => {
  assert.deepEqual(runs("*/20 * * * *"), ["2026-12-24T10:20", "2026-12-24T10:40", "2026-12-24T11:00"]);
  assert.deepEqual(runs("30 8 * * 1-5"), ["2026-12-25T08:30", "2026-12-28T08:30", "2026-12-29T08:30"]);
  assert.deepEqual(runs("0 0 29 2 *"), ["2028-02-29T00:00", "2032-02-29T00:00", "2036-02-29T00:00"]);
  assert.deepEqual(runs("0 0 31 * *"), ["2026-12-31T00:00", "2027-01-31T00:00", "2027-03-31T00:00"]);
});

test("needs only one of two limited day fields", () => {
  assert.deepEqual(runs("0 0 1 * 5"), ["2026-12-25T00:00", "2027-01-01T00:00", "2027-01-08T00:00"]);
  assert.deepEqual(runs("0 0 */31 * 5", 1), ["2027-01-01T00:00"]);
  assert.match(explainCron("0 0 1 * 5", "utc", NOW).notice!.title, /enough/);
});

test("skips hours that a time zone skips", () => {
  const before = process.env.TZ;
  process.env.TZ = "Europe/Berlin";
  try {
    const [first] = nextRuns(parseCron("30 2 * * *"), new Date("2027-03-27T12:00:00Z"), 1, false);
    assert.equal(first.toISOString(), "2027-03-29T00:30:00.000Z");
  } finally {
    if (before === undefined) delete process.env.TZ;
    else process.env.TZ = before;
  }
});

test("says when a schedule never runs, quickly", () => {
  const start = performance.now();
  assert.equal(explainCron("0 0 30 2 *", "utc", NOW).notice!.title, "This schedule never runs");
  assert.ok(performance.now() - start < 1_000);
});

test("names the field that is wrong", () => {
  const cases: [string, RegExp][] = [["60 * * * *", /minute "60" is wrong: use 0 to 59/], ["* 5-2 * * *", /hour/], ["* * 0 * *", /day of the month/], ["* * * foo *", /month "foo".*FEB/], ["* * * * 8", /day of the week/], ["*/0 * * * *", /step/], ["* * *", /five fields/], ["0 0 0 * * *", /more than five/], ["@reboot", /no times/], ["@x", /Unknown shortcut/], ["1-2-3 * * * *", /two ends/], [", * * * *", /minute/]];
  for (const [text, message] of cases) assert.throws(() => parseCron(text), { message }, text);
});
