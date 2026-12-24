import { InputError, type TextResult } from "@/lib/text-tool";

const UNITS = [
  { name: "seconds", digits: 11, perMs: 1 / 1_000 },
  { name: "milliseconds", digits: 14, perMs: 1 },
  { name: "microseconds", digits: 17, perMs: 1_000 },
  { name: "nanoseconds", digits: 20, perMs: 1_000_000 },
];
/** The range of dates in JavaScript. */
const MAX_MS = 8.64e15;
const ISO = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?\s*(Z|UTC|GMT|WIB|WITA|WIT|[+-]\d{2}:?\d{2})?)?$/i;
const ZONES: Record<string, string> = { Z: "+00:00", UTC: "+00:00", GMT: "+00:00", WIB: "+07:00", WITA: "+08:00", WIT: "+09:00" };

type Reading = { ms: number; readAs: string };

function readNumber(text: string): Reading {
  const digits = text.replace(/^-|\..*$/g, "").length;
  const unit = UNITS.find((item) => digits <= item.digits);
  const ms = unit && Number(text) / unit.perMs;
  if (!unit || Math.abs(ms!) > MAX_MS) throw new InputError("This number is too large to be a time.");
  return { ms: Math.floor(ms!), readAs: `Unix time in ${unit.name}` };
}

function readDate(text: string): Reading {
  const iso = ISO.exec(text);
  if (!iso) {
    if (/^\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}/.test(text)) throw new InputError("This date can be read in two ways. Write the year first, such as 2026-05-04.");
    // Such as "Thu, 24 Dec 2026 10:00:00 +0700" from an email. A month in letters leaves no doubt.
    const ms = /[a-z]{3}/i.test(text) && /\d{4}/.test(text) ? Date.parse(text) : NaN;
    if (Number.isNaN(ms)) throw new InputError("This is not a time we can read. Enter Unix time, such as 1766534400, or a date, such as 2026-12-24 10:30.");
    return { ms, readAs: /(?:[+-]\d{4}|\b(?:GMT|UTC|Z))\b/.test(text) ? "Date" : "Date in the time zone of your device" };
  }

  const [, year, month, day, hour = "0", minute = "0", second = "0", fraction = "", zone] = iso;
  const parts = [year, month, day, hour, minute, second].map(Number);
  const [y, mo, d, h, mi, s] = parts;
  const check = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
  // JavaScript turns 30 February into 2 March without a word.
  if (y < 100 || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d || h > 23 || mi > 59 || s > 59) throw new InputError("This date or time does not exist. Check the day, month and hour.");
  const millis = Number(fraction.slice(0, 3).padEnd(3, "0"));
  if (!zone) return { ms: new Date(y, mo - 1, d, h, mi, s, millis).getTime(), readAs: "Date in the time zone of your device" };
  const [, sign, offsetHours, offsetMinutes] = /^([+-])(\d{2}):?(\d{2})$/.exec(ZONES[zone.toUpperCase()] ?? zone)!;
  const offset = (Number(offsetHours) * 60 + Number(offsetMinutes)) * 60_000 * (sign === "-" ? -1 : 1);
  return { ms: check.getTime() + millis - offset, readAs: "Date with a time zone" };
}

const inZone = (ms: number, timeZone?: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZone }).format(ms);

function relative(ms: number, now: number): string {
  const seconds = (ms - now) / 1_000;
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [["year", 31_557_600], ["month", 2_629_800], ["day", 86_400], ["hour", 3_600], ["minute", 60], ["second", 1]];
  const [unit, size] = steps.find(([, size]) => Math.abs(seconds) >= size) ?? steps.at(-1)!;
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(Math.trunc(seconds / size), unit);
}

export function convertTime(input: string, now = Date.now()): TextResult {
  const text = input.trim();
  if (!text) throw new InputError("Enter a time.");
  const { ms, readAs } = /^-?\d+(?:\.\d+)?$/.test(text) ? readNumber(text) : readDate(text);
  return {
    rows: [
      { label: "Read as", value: readAs },
      { label: "UTC", value: inZone(ms, "UTC") },
      { label: "Jakarta (WIB)", value: inZone(ms, "Asia/Jakarta") },
      { label: "Your device", value: `${inZone(ms)} (${Intl.DateTimeFormat().resolvedOptions().timeZone})` },
      { label: "Compared to now", value: relative(ms, now) },
      { label: "ISO 8601", value: new Date(ms).toISOString() },
      { label: "Unix seconds", value: String(Math.floor(ms / 1_000)) },
      { label: "Unix milliseconds", value: String(ms) },
    ],
  };
}
