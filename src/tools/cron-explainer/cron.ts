import { InputError, type TextResult } from "@/lib/text-tool";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const FIELDS = [
  { name: "minute", min: 0, max: 59 },
  { name: "hour", min: 0, max: 23 },
  { name: "day of the month", min: 1, max: 31 },
  { name: "month", min: 1, max: 12, names: MONTHS },
  // 7 is Sunday as well.
  { name: "day of the week", min: 0, max: 7, names: DAYS },
];
const SHORTCUTS: Record<string, string> = { "@yearly": "0 0 1 1 *", "@annually": "0 0 1 1 *", "@monthly": "0 0 1 * *", "@weekly": "0 0 * * 0", "@daily": "0 0 * * *", "@midnight": "0 0 * * *", "@hourly": "0 * * * *" };
/** Long enough to reach the next 29 February on any day of the week. */
const MAX_DAYS = 366 * 41;

type Field = { values: number[]; /** Written with a star, which decides how the two day fields combine. */ isStar: boolean; step: number | null };
export type Schedule = Record<"minute" | "hour" | "day" | "month" | "weekday", Field>;

function parseField(text: string, { name, min, max, names }: (typeof FIELDS)[number]): Field {
  const wrong = (reason: string): never => {
    throw new InputError(`The ${name} "${text}" is wrong: ${reason}`);
  };
  const number = (part: string): number => {
    const named = names?.findIndex((item) => item.slice(0, 3).toLowerCase() === part.toLowerCase()) ?? -1;
    const value = named >= 0 ? named + (name === "month" ? 1 : 0) : /^\d{1,2}$/.test(part) ? Number(part) : NaN;
    return value >= min && value <= max ? value : wrong(`use ${min} to ${max}${names ? ", or a name such as " + names[1].slice(0, 3).toUpperCase() : ""}.`);
  };
  const values = new Set<number>();
  for (const part of text.split(",")) {
    const [range, step, ...rest] = part.split("/");
    if (rest.length > 0 || (step !== undefined && !/^[1-9]\d?$/.test(step))) wrong("the step after / must be a number from 1 to 99.");
    const [from, to, ...others] = range === "*" ? [String(min), String(name === "day of the week" ? 6 : max)] : range.split("-");
    if (others.length > 0) wrong("a range has two ends, such as 1-5.");
    const start = number(from);
    // "5/10" means from 5 on, every 10.
    const end = to !== undefined ? number(to) : step ? max : start;
    if (end < start) wrong("the start of a range must come before its end.");
    for (let value = start; value <= end; value += Number(step ?? 1)) values.add(name === "day of the week" ? value % 7 : value);
  }
  const step = /^\*\/(\d+)$/.exec(text);
  return { values: [...values].sort((a, b) => a - b), isStar: text.startsWith("*"), step: step && Number(step[1]) };
}

export function parseCron(input: string): Schedule {
  const text = input.trim().toLowerCase();
  if (text === "@reboot") throw new InputError("@reboot runs once when the computer starts, so it has no times.");
  if (text.startsWith("@") && !Object.hasOwn(SHORTCUTS, text)) throw new InputError(`Unknown shortcut. Known ones are ${Object.keys(SHORTCUTS).join(", ")}.`);
  const parts = (SHORTCUTS[text] ?? input.trim()).split(/\s+/);
  if (parts.length === 6 || parts.length === 7) throw new InputError("This has more than five fields. Some programs add seconds or a year, which this tool does not read. If the first field is seconds, leave it out.");
  if (parts.length !== 5) throw new InputError("A schedule has five fields: minute, hour, day of the month, month and day of the week.");
  const [minute, hour, day, month, weekday] = parts.map((part, index) => parseField(part, FIELDS[index]));
  return { minute, hour, day, month, weekday };
}

const isAll = ({ values }: Field, count: number) => values.length === count;
const two = (value: number) => String(value).padStart(2, "0");

function listed(items: string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items[0];
}

/** "1, 2, 3, 5" as "1 to 3 and 5". */
function ranges(values: number[], name: (value: number) => string = String): string {
  const parts: string[] = [];
  for (let i = 0; i < values.length; ) {
    let end = i;
    while (values[end + 1] === values[end] + 1) end++;
    if (end - i >= 2) parts.push(`${name(values[i])} to ${name(values[end])}`);
    else for (let j = i; j <= end; j++) parts.push(name(values[j]));
    i = end + 1;
  }
  return listed(parts);
}

function describeTime({ minute, hour }: Schedule): string {
  const hours = isAll(hour, 24) ? "" : hour.step && 24 % hour.step === 0 ? `, every ${hour.step} hours` : `, in the hours ${ranges(hour.values, two)}`;
  if (isAll(minute, 60)) return `Every minute${hours}`;
  if (!isAll(hour, 24) && minute.values.length * hour.values.length <= 6) return `At ${listed(hour.values.flatMap((h) => minute.values.map((m) => `${two(h)}:${two(m)}`)))}`;
  if (minute.step && 60 % minute.step === 0) return `Every ${minute.step} minutes${hours}`;
  return `At minute ${ranges(minute.values)} of every hour${hours}`;
}

export function describe(schedule: Schedule): string {
  const { day, month, weekday } = schedule;
  const days = isAll(day, 31) ? "" : `on day ${ranges(day.values)} of the month`;
  const weekdays = isAll(weekday, 7) ? "" : `on ${ranges(weekday.values, (value) => DAYS[value])}`;
  const joined = days && weekdays ? `${days} ${day.isStar || weekday.isStar ? "if it falls" : "or"} ${weekdays}` : days || weekdays || "every day";
  const months = isAll(month, 12) ? "" : ` in ${ranges(month.values, (value) => MONTHS[value - 1])}`;
  return `${describeTime(schedule)}, ${joined}${months}.`;
}

/** When both day fields are limited, one of them is enough. That is how cron has always worked. */
export const eitherDay = ({ day, weekday }: Schedule) => !day.isStar && !weekday.isStar && !isAll(day, 31) && !isAll(weekday, 7);

export function nextRuns(schedule: Schedule, from: Date, count: number, isUtc: boolean): Date[] {
  const { minute, hour, day, month, weekday } = schedule;
  const runs: Date[] = [];
  const [year, monthIndex, date] = isUtc ? [from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()] : [from.getFullYear(), from.getMonth(), from.getDate()];
  for (let i = 0; i < MAX_DAYS && runs.length < count; i++) {
    // Calendar days have no time zone, so UTC keeps the counting simple.
    const calendar = new Date(Date.UTC(year, monthIndex, date + i));
    const [y, m, d] = [calendar.getUTCFullYear(), calendar.getUTCMonth(), calendar.getUTCDate()];
    if (!month.values.includes(m + 1)) continue;
    const [isDay, isWeekday] = [day.values.includes(d), weekday.values.includes(calendar.getUTCDay())];
    if (eitherDay(schedule) ? !isDay && !isWeekday : !isDay || !isWeekday) continue;
    for (const h of hour.values)
      for (const mi of minute.values) {
        const run = isUtc ? new Date(Date.UTC(y, m, d, h, mi)) : new Date(y, m, d, h, mi);
        // An hour that is skipped when summer time starts does not exist.
        const exists = isUtc || (run.getHours() === h && run.getMinutes() === mi);
        if (exists && run > from && runs.length < count) runs.push(run);
      }
  }
  return runs;
}

export function explainCron(input: string, mode: "device" | "utc", now = new Date()): TextResult {
  if (!input.trim()) throw new InputError("Enter a schedule, such as 30 8 * * 1-5.");
  const schedule = parseCron(input);
  const isUtc = mode === "utc";
  const format = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: isUtc ? "UTC" : undefined });
  const runs = nextRuns(schedule, now, 5, isUtc);
  const values = [{ label: "In words", value: describe(schedule) }];
  if (runs.length === 0) return { notice: { tone: "danger", title: "This schedule never runs", text: "No date fits it. Check the day and the month." }, values };
  return {
    notice: eitherDay(schedule) ? { title: "One of the two day fields is enough", text: "Cron runs this when the day of the month or the day of the week fits, not only when both do." } : undefined,
    values,
    lists: [{ title: `Next runs, ${isUtc ? "UTC" : `${Intl.DateTimeFormat().resolvedOptions().timeZone} time`}`, what: "run", items: runs.map((run) => ({ value: format.format(run) })) }],
  };
}
