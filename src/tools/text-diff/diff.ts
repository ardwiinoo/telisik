import { plural } from "@/lib/format";
import type { TextResult } from "@/lib/text-tool";

type Line = NonNullable<TextResult["lines"]>[number];

/** Beyond this many differences, finding the shortest list takes too much memory. */
const MAX_CHANGES = 2_000;
/** Equal lines shown around a change. */
const CONTEXT = 3;

/**
 * Myers' algorithm: the shortest list of removed and added lines that turns `a` into `b`.
 * Returns null when the texts have too little in common.
 */
export function diffLines(a: string[], b: string[], isSame: (x: string, y: string) => boolean): Line[] | null {
  let start = 0;
  while (start < a.length && start < b.length && isSame(a[start], b[start])) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && isSame(a[a.length - 1 - end], b[b.length - 1 - end])) end++;
  const n = a.length - start - end;
  const m = b.length - start - end;

  // furthest[k + offset] is how far along `a` a path on diagonal k gets with d changes.
  const limit = Math.min(n + m, MAX_CHANGES);
  const offset = limit + 1;
  const furthest = new Int32Array(2 * limit + 3);
  const history: Int32Array[] = [];
  let found = -1;
  for (let d = 0; d <= limit && found < 0; d++) {
    history.push(furthest.slice(offset - d - 1, offset + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && furthest[offset + k - 1] < furthest[offset + k + 1]) ? furthest[offset + k + 1] : furthest[offset + k - 1] + 1;
      while (x < n && x - k < m && isSame(a[start + x], b[start + x - k])) x++;
      furthest[offset + k] = x;
      if (x >= n && x - k >= m) {
        found = d;
        break;
      }
    }
  }
  if (found < 0) return null;

  const middle: Line[] = [];
  let x = n;
  let y = m;
  for (let d = found; d >= 0; d--) {
    const before = history[d];
    const at = (k: number) => before[k + d + 1];
    const k = x - y;
    const previousK = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1;
    const previousX = d === 0 ? 0 : at(previousK);
    const previousY = d === 0 ? 0 : previousX - previousK;
    for (; x > previousX && y > previousY; x--) middle.push({ kind: "same", text: b[start + --y] });
    if (d > 0) middle.push(x === previousX ? { kind: "added", text: b[start + --y] } : { kind: "removed", text: a[start + --x] });
  }
  const same = (text: string): Line => ({ kind: "same", text });
  return [...b.slice(0, start).map(same), ...middle.reverse(), ...b.slice(b.length - end).map(same)];
}

/** Hides long stretches of equal lines. */
function shorten(lines: Line[]): Line[] {
  const near = new Uint8Array(lines.length);
  lines.forEach(({ kind }, index) => {
    if (kind !== "same") near.fill(1, Math.max(0, index - CONTEXT), index + CONTEXT + 1);
  });
  const result: Line[] = [];
  for (let i = 0; i < lines.length; ) {
    let end = i;
    while (end < lines.length && !near[end]) end++;
    if (end - i > 1) result.push({ kind: "skipped", text: `${plural(end - i, "equal line")} hidden` });
    else if (end > i) result.push(lines[i]);
    if (end < lines.length) result.push(lines[end]);
    i = end + 1;
  }
  return result;
}

export function compare(original: string, changed: string, mode: "exact" | "spaces"): TextResult {
  const split = (text: string) => (text === "" ? [] : text.split(/\r\n|\n/));
  const a = split(original);
  const b = split(changed);
  const plain = (line: string) => line.trim().replace(/\s+/g, " ");
  const lines = diffLines(a, b, mode === "exact" ? (x, y) => x === y : (x, y) => x === y || plain(x) === plain(y));
  if (!lines)
    return { notice: { title: "These texts are too different", text: `They differ in more than ${MAX_CHANGES.toLocaleString("en-US")} lines. Compare smaller parts.` } };
  const count = (kind: Line["kind"]) => lines.filter((line) => line.kind === kind).length;
  const added = count("added");
  const removed = count("removed");
  if (added + removed === 0) return { notice: { tone: "neutral", title: mode === "exact" ? "The texts are equal" : "The texts are equal, apart from spaces" } };
  return { notice: { tone: "neutral", title: `${plural(added, "line")} added, ${plural(removed, "line")} removed` }, lines: shorten(lines) };
}
