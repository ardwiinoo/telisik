import { someOf, type TextResult } from "@/lib/text-tool";

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const NAMES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };

export function encodeEntities(text: string): TextResult {
  const value = text.replace(/[&<>"']/g, (char) => ESCAPES[char]);
  const ascii = value.replace(/[^\0-\x7f]/gu, (char) => `&#x${char.codePointAt(0)!.toString(16).toUpperCase()};`);
  return { values: [{ label: "Encoded", value }, ...(ascii === value ? [] : [{ label: "Encoded, with plain ASCII only", value: ascii }])] };
}

/** The browser knows all 2,000 or so names. It only ever sees a name, so nothing in the input can run. */
function askBrowser(name: string): string | null {
  const text = new DOMParser().parseFromString(`&${name};`, "text/html").body.textContent;
  return text && text !== `&${name};` ? text : null;
}

function fromNumber(code: number): string {
  // Old pages number these characters as Windows does, and browsers follow them.
  if (code >= 0x80 && code <= 0x9f) return new TextDecoder("windows-1252").decode(Uint8Array.of(code));
  const isCharacter = code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff);
  return isCharacter ? String.fromCodePoint(code) : "\ufffd";
}

export function decodeEntities(text: string, lookUp = askBrowser): TextResult {
  const unknown: string[] = [];
  const value = text.replace(/&(?:#x([0-9a-f]{1,8})|#(\d{1,10})|([a-z][a-z0-9]{1,31}));/gi, (entity, hex, decimal, name) => {
    if (!name) return fromNumber(hex ? parseInt(hex, 16) : Number(decimal));
    const char = Object.hasOwn(NAMES, name) ? NAMES[name] : lookUp(name);
    if (char === null) unknown.push(entity);
    return char ?? entity;
  });
  return {
    notice: unknown.length > 0 ? { title: "Some names are not HTML entities", text: `Left as they are: ${someOf(unknown)}` } : undefined,
    values: [{ label: "Decoded", value }],
  };
}
