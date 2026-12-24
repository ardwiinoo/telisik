import { InputError } from "./text-tool";

/**
 * JSON that keeps what JavaScript objects lose: every digit of a number, how a string
 * was written, the order of keys and keys that repeat. `raw` is the original text.
 */
export type JsonNode =
  | { kind: "scalar"; raw: string; value: string | number | boolean | null }
  | { kind: "array"; items: JsonNode[] }
  | { kind: "object"; entries: { raw: string; key: string; node: JsonNode }[] };

const MAX_DEPTH = 500;
const SPACE = /[ \t\r\n]*/y;
const STRING = /"[^"\\\0-\x1f]*(?:\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4})[^"\\\0-\x1f]*)*"/y;
const PLAIN = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?(?![\w.+-])|(?:true|false|null)(?!\w)/y;

export function describePosition(text: string, position: number): string {
  const before = text.slice(0, position);
  return `line ${before.split("\n").length}, column ${position - before.lastIndexOf("\n")}`;
}

/** Throws InputError with the line and column of the first mistake. */
export function parseJson(text: string): JsonNode {
  let at = text.startsWith("\ufeff") ? 1 : 0;

  function take(pattern: RegExp): string | null {
    pattern.lastIndex = at;
    const match = pattern.exec(text);
    if (match) at += match[0].length;
    return match && match[0];
  }
  function fail(expected: string): never {
    const next = text[at];
    const where = describePosition(text, at);
    if (next === undefined) throw new InputError(`This JSON is not complete. It ends at ${where}, where ${expected} is missing.`);
    let tip = "";
    if (next === "'") tip = " JSON uses double quotes only.";
    else if (next === "/") tip = " JSON has no comments.";
    else if (next === '"') tip = " The text in quotes has no end, a line break in it, or a wrong backslash.";
    else if (next === "}" || next === "]") tip = " There may be a comma too many before it.";
    throw new InputError(`Mistake at ${where}: found ${next === '"' ? "a broken text" : `"${String.fromCodePoint(text.codePointAt(at)!)}"`} where ${expected} should be.${tip}`);
  }

  function value(depth: number): JsonNode {
    if (depth > MAX_DEPTH) throw new InputError(`This JSON is nested more than ${MAX_DEPTH} levels deep, which this tool does not read.`);
    take(SPACE);
    if (text[at] === "{") {
      at++;
      const entries: Extract<JsonNode, { kind: "object" }>["entries"] = [];
      take(SPACE);
      if (text[at] === "}") return at++, { kind: "object", entries };
      for (;;) {
        take(SPACE);
        const raw = take(STRING) ?? fail("a key in double quotes");
        take(SPACE);
        if (text[at] !== ":") fail("a colon");
        at++;
        entries.push({ raw, key: JSON.parse(raw), node: value(depth + 1) });
        take(SPACE);
        if (text[at] === "}") return at++, { kind: "object", entries };
        if (text[at] !== ",") fail("a comma or }");
        at++;
      }
    }
    if (text[at] === "[") {
      at++;
      const items: JsonNode[] = [];
      take(SPACE);
      if (text[at] === "]") return at++, { kind: "array", items };
      for (;;) {
        items.push(value(depth + 1));
        take(SPACE);
        if (text[at] === "]") return at++, { kind: "array", items };
        if (text[at] !== ",") fail("a comma or ]");
        at++;
      }
    }
    const raw = take(STRING) ?? take(PLAIN) ?? fail("a value");
    return { kind: "scalar", raw, value: JSON.parse(raw) };
  }

  const node = value(0);
  take(SPACE);
  if (at < text.length) fail("the end");
  return node;
}

/** Without an indent, everything goes on one line. */
export function writeJson(node: JsonNode, indent = "", before = "\n"): string {
  if (node.kind === "scalar") return node.raw;
  const inner = before + indent;
  const parts = node.kind === "array" ? node.items.map((item) => writeJson(item, indent, inner)) : node.entries.map(({ raw, node: item }) => `${raw}:${indent && " "}${writeJson(item, indent, inner)}`);
  const [open, close] = node.kind === "array" ? "[]" : "{}";
  if (parts.length === 0) return open + close;
  return indent ? `${open}${inner}${parts.join(`,${inner}`)}${before}${close}` : `${open}${parts.join(",")}${close}`;
}
