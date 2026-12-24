import { decodedResult, toBytes, toHex } from "@/lib/bytes";
import { InputError, type TextResult } from "@/lib/text-tool";

export function encodeText(text: string): TextResult {
  const bytes = toBytes(text);
  return {
    values: [
      { label: "Hexadecimal", value: toHex(bytes, " ") },
      { label: "Binary", value: Array.from(bytes, (byte) => byte.toString(2).padStart(8, "0")).join(" ") },
    ],
  };
}

const FORMS = {
  hex: { base: 16, size: 2, prefix: /0x|\\x/gi, wrong: /[^0-9a-f]/i, name: "hexadecimal", digits: "0 to 9 and A to F" },
  binary: { base: 2, size: 8, prefix: /0b/gi, wrong: /[^01]/, name: "binary", digits: "0 and 1" },
};

export function decodeDigits(input: string, form: keyof typeof FORMS): TextResult {
  const { base, size, prefix, wrong, name, digits } = FORMS[form];
  const text = input.replace(prefix, " ").replace(/[\s,:;-]+/g, "");
  const found = wrong.exec(text);
  if (found) throw new InputError(`This is not ${name}: "${String.fromCodePoint(text.codePointAt(found.index)!)}" is not a digit in it. It has only ${digits}.`);
  if (text.length % size) throw new InputError(`This is incomplete. Every byte needs ${size} digits, and ${text.length % size} are left over.`);
  return decodedResult(Uint8Array.from({ length: text.length / size }, (_, i) => parseInt(text.slice(i * size, (i + 1) * size), base)));
}
