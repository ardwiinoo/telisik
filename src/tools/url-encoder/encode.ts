import { InputError, type TextResult } from "@/lib/text-tool";

/** Half of a character pair cannot be encoded, so it becomes a replacement character. */
const repair = (text: string) => new TextDecoder("utf-8", { ignoreBOM: true }).decode(new TextEncoder().encode(text));

export const encodeValue = (text: string): TextResult => ({
  values: [{ label: "Encoded", value: encodeURIComponent(repair(text)).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`) }],
});

/** Leaves the parts that give an address its structure, and codes that are there already. */
export const encodeAddress = (text: string): TextResult => ({
  values: [{ label: "Encoded", value: encodeURI(repair(text.trim())).replace(/%25([0-9a-f]{2})/gi, "%$1") }],
});

export function decodeUrl(text: string): TextResult {
  const broken = /%(?![0-9a-f]{2}).{0,2}/i.exec(text);
  if (broken) throw new InputError(`"${broken[0]}" is not a valid code. A percent sign must be followed by two hexadecimal digits.`);
  try {
    const values = [{ label: "Decoded", value: decodeURIComponent(text) }];
    if (text.includes("+")) values.push({ label: "Decoded, with + as a space", value: decodeURIComponent(text.replaceAll("+", " ")) });
    return { values };
  } catch {
    throw new InputError("The codes in this text do not form readable characters. It may be cut off, or not be UTF-8.");
  }
}
