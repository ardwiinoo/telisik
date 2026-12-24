import { decodedResult, toBytes } from "@/lib/bytes";
import { InputError, type TextResult } from "@/lib/text-tool";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function encodeBase32(text: string): TextResult {
  let value = "";
  let bits = 0;
  let buffer = 0;
  for (const byte of toBytes(text)) {
    buffer = ((buffer << 8) | byte) & 0xfff;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      value += ALPHABET[(buffer >> bits) & 31];
    }
  }
  if (bits > 0) value += ALPHABET[(buffer << (5 - bits)) & 31];
  return { values: [{ label: "Base32", value: value.padEnd(Math.ceil(value.length / 8) * 8, "=") }] };
}

/** Ignores case, spaces, hyphens and padding, because keys for authenticator apps are written that way. */
export function fromBase32(input: string): Uint8Array {
  const text = input.replace(/[\s-]+/g, "").replace(/={1,6}$/, "").toUpperCase();
  const bytes: number[] = [];
  let bits = 0;
  let buffer = 0;
  for (const char of text) {
    const value = ALPHABET.indexOf(char);
    if (value < 0) throw new InputError(`This is not valid Base32: it does not use the character "${char}". It has only the letters A to Z and the digits 2 to 7.`);
    buffer = ((buffer << 5) | value) & 0xfff;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 255);
    }
  }
  if ([1, 3, 6].includes(text.length % 8)) throw new InputError("This Base32 is incomplete. A part at the start or end is missing.");
  return Uint8Array.from(bytes);
}

export const decodeBase32 = (input: string): TextResult => decodedResult(fromBase32(input));
