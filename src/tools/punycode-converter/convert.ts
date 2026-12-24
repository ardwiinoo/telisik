import { parseDomain } from "@/lib/domain";
import { plural } from "@/lib/format";
import { InputError, type TextResult } from "@/lib/text-tool";
import { decodeLabel } from "@/tools/lookalike-characters/punycode";

/** The readable form of a name such as xn--mnchen-3ya.de. Null when a part is damaged. */
export function toReadable(domain: string): string | null {
  const labels = domain.toLowerCase().split(".").map((label) => (label.startsWith("xn--") ? decodeLabel(label) : label));
  if (labels.includes(null)) return null;
  const readable = labels.join(".");
  // Several spellings can decode to the same text, but only one is right.
  return parseDomain(readable) === domain.toLowerCase() ? readable : null;
}

export function convertNames(input: string): TextResult {
  const names = input.split(/[\s,;]+/).filter(Boolean);
  if (names.length === 0) return {};
  const converted = names.map((name) => {
    const isEncoded = /(^|\.|\/)xn--/i.test(name);
    const ascii = parseDomain(name);
    if (isEncoded && ascii === null) throw new InputError(`${name} is damaged: a part that starts with xn-- cannot be decoded.`);
    if (ascii === null) throw new InputError(`${name} is not a domain name. Write it like münchen.de, one per line.`);
    const readable = toReadable(ascii);
    if (readable === null) throw new InputError(`${name} is damaged: a part that starts with xn-- cannot be decoded.`);
    return { name, ascii, readable, isEncoded };
  });
  const changed = converted.filter(({ ascii, readable }) => ascii !== readable).length;
  return {
    ...(changed === 0 && { notice: { tone: "neutral" as const, title: "Nothing to convert", text: "These names only use plain letters, digits and hyphens, so both forms are the same." } }),
    values: [{ label: converted.length === 1 ? "Converted" : `Converted, ${plural(converted.length, "name")}`, value: converted.map(({ isEncoded, ascii, readable }) => (isEncoded ? readable : ascii)).join("\n") }],
    lists: [{ title: "Both forms", what: "name", items: converted.map(({ ascii, readable }) => ({ value: ascii, note: readable })) }],
  };
}
