import { decodedResult, toBytes } from "@/lib/bytes";
import { InputError, type TextResult } from "@/lib/text-tool";

export function encodeBase64(text: string): TextResult {
  const bytes = toBytes(text);
  let binary = "";
  // In parts, because a function takes only so many arguments.
  for (let i = 0; i < bytes.length; i += 8_192) binary += String.fromCharCode(...bytes.subarray(i, i + 8_192));
  const value = btoa(binary);
  return {
    values: [
      { label: "Base64", value },
      { label: "Base64, safe for URLs", value: value.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "") },
    ],
  };
}

/** Takes both alphabets, with or without padding, line breaks or a `data:` address in front. */
export function decodeBase64(input: string): TextResult {
  const text = input.replace(/^\s*data:[^,]{0,200};base64,/i, "").replace(/\s+/g, "").replaceAll("-", "+").replaceAll("_", "/").replace(/={1,2}$/, "");
  const wrong = text.search(/[^A-Za-z0-9+/]/);
  if (wrong >= 0) throw new InputError(`This is not valid Base64: it does not use the character "${String.fromCodePoint(text.codePointAt(wrong)!)}".`);
  if (text.length % 4 === 1) throw new InputError("This Base64 is incomplete. A part at the start or end is missing.");
  return decodedResult(Uint8Array.from(atob(text), (char) => char.charCodeAt(0)));
}
