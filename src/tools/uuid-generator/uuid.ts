import { InputError, type TextResult } from "@/lib/text-tool";
import { toHex } from "@/lib/bytes";

export type Version = 4 | 7;
export const MAX_COUNT = 100;

function format(bytes: Uint8Array): string {
  return toHex(bytes).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

/** RFC 9562. Version 7 starts with the time, so later ones sort after earlier ones. */
export function makeUuid(version: Version, now = Date.now()): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  if (version === 7) for (let i = 5, rest = now; i >= 0; i--, rest = Math.floor(rest / 256)) bytes[i] = rest % 256;
  bytes[6] = (version << 4) | (bytes[6] & 0x0f);
  bytes[8] = 0x80 | (bytes[8] & 0x3f);
  return format(bytes);
}

/** A set made in the same millisecond is sorted, so that its order holds as well. */
export function makeUuids(version: Version, count: number): string[] {
  const now = Date.now();
  const uuids = Array.from({ length: count }, () => makeUuid(version, now));
  return version === 7 ? uuids.sort() : uuids;
}

const KINDS: Record<string, string> = { 1: "time and network card", 2: "DCE security", 3: "MD5 of a name", 4: "random", 5: "SHA-1 of a name", 6: "time, sortable", 7: "time and random, sortable", 8: "custom" };
/** From the start of the Gregorian calendar in 1582 to 1970, in milliseconds. */
const GREGORIAN_OFFSET_MS = 12_219_292_800_000;

function timeOf(hex: string, version: string): number | null {
  if (version === "7") return parseInt(hex.slice(0, 12), 16);
  const ticks = version === "1" ? hex.slice(13, 16) + hex.slice(8, 12) + hex.slice(0, 8) : version === "6" ? hex.slice(0, 12) + hex.slice(13, 16) : null;
  return ticks === null ? null : Number(BigInt(`0x${ticks}`) / BigInt(10_000)) - GREGORIAN_OFFSET_MS;
}

export function readUuid(input: string): TextResult {
  const hex = input.trim().replace(/^urn:uuid:/i, "").replace(/[{}-]/g, "").toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(hex)) throw new InputError("This is not a UUID. It has 32 hexadecimal digits, such as 123e4567-e89b-42d3-a456-426614174000.");
  if (/^0+$/.test(hex)) return { rows: [{ label: "Kind", value: "Nil, stands for no UUID" }] };
  if (/^f+$/.test(hex)) return { rows: [{ label: "Kind", value: "Max, the highest UUID" }] };
  if (!/[89ab]/.test(hex[16])) return { rows: [{ label: "Kind", value: "Not in the standard form, so it has no version" }] };
  const version = hex[12];
  const time = timeOf(hex, version);
  const rows = [{ label: "Version", value: KINDS[version] ? `${version} (${KINDS[version]})` : `${version} (unknown)` }];
  if (time !== null) rows.push({ label: "Created", value: new Date(time).toISOString() });
  if (version === "1") rows.push({ label: "Network card", value: hex.slice(20).replace(/(..)(?=.)/g, "$1:") });
  return { rows };
}
