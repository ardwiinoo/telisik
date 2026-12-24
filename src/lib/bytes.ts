import { InputError, type TextResult } from "./text-tool";

export const toBytes = (text: string) => new TextEncoder().encode(text);

export const toHex = (bytes: Uint8Array, separator = "") =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(separator);

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  // In parts, because a function takes only so many arguments.
  for (let i = 0; i < bytes.length; i += 8_192) binary += String.fromCharCode(...bytes.subarray(i, i + 8_192));
  return btoa(binary);
}

/** Null when the bytes are not UTF-8 text, or hold control characters that text does not have. */
export function toText(bytes: Uint8Array): string | null {
  try {
    const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    return /[\0-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text) ? null : text;
  } catch {
    return null;
  }
}

/** Shows decoded bytes as text where possible, otherwise in hexadecimal. */
export function decodedResult(bytes: Uint8Array): TextResult {
  if (bytes.length === 0) throw new InputError("There is nothing to decode yet.");
  const text = toText(bytes);
  if (text !== null) return { values: [{ label: "Text", value: text }] };
  return {
    notice: { tone: "neutral", title: "This is not text", text: "The decoded data is binary, such as an image or a key, so its bytes are shown instead." },
    values: [{ label: "Bytes in hexadecimal", value: toHex(bytes, " ") }],
  };
}
