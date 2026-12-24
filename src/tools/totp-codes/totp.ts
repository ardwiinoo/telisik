import { InputError } from "@/lib/text-tool";
import { fromBase32 } from "@/tools/base32/codec";

// Time-based one-time passwords, RFC 6238.

export const HASHES = ["SHA-1", "SHA-256", "SHA-512"] as const;
export type Hash = (typeof HASHES)[number];
export type Key = { secret: Uint8Array; digits: number; period: number; hash: Hash; /** Account it belongs to. */ label: string };

const invalid = (message: string) => new InputError(message);

/** Takes a key as sites show it, or the address inside their QR code. */
export function readKey(input: string): Key {
  const text = input.trim();
  if (!/^otpauth:/i.test(text)) {
    if (/^https?:/i.test(text)) throw invalid("This is a web address, not a key. Copy the key that the site shows under its QR code.");
    return { secret: secretFrom(text), digits: 6, period: 30, hash: "SHA-1", label: "" };
  }
  if (/^otpauth:\/\/hotp\//i.test(text)) throw invalid("This key counts uses instead of time, which is not supported.");
  if (!URL.canParse(text) || !/^otpauth:\/\/totp\//i.test(text)) throw invalid("This otpauth address is not complete. Copy it again.");
  const url = new URL(text);
  const number = (name: string, usual: number, min: number, max: number) => {
    const value = Number(url.searchParams.get(name) ?? usual);
    if (!Number.isInteger(value) || value < min || value > max) throw invalid(`The part "${name}" of this address is not usable.`);
    return value;
  };
  const asked = (url.searchParams.get("algorithm") ?? "SHA1").toUpperCase().replace(/^SHA-?/, "SHA-");
  const hash = HASHES.find((name) => name === asked);
  if (!hash) throw invalid(`The algorithm ${asked} is not supported.`);
  let label = url.pathname.replace(/^\/+(?:totp\/)?/, "");
  try {
    label = decodeURIComponent(label);
  } catch {
    // Shown as it is.
  }
  const issuer = url.searchParams.get("issuer");
  return { secret: secretFrom(url.searchParams.get("secret") ?? ""), digits: number("digits", 6, 6, 8), period: number("period", 30, 10, 300), hash, label: issuer && !label.startsWith(issuer) ? `${issuer}: ${label}` : label };
}

function secretFrom(text: string): Uint8Array {
  const secret = fromBase32(text);
  if (secret.length === 0) throw invalid("Enter the key first.");
  if (secret.length < 5) throw invalid("This key is too short. Check that you copied all of it.");
  return secret;
}

/** The code for a moment, in milliseconds since 1970. */
export async function codeAt({ secret, digits, period, hash }: Omit<Key, "label">, time: number): Promise<string> {
  const counter = new DataView(new ArrayBuffer(8));
  const step = Math.floor(time / 1_000 / period);
  counter.setUint32(0, Math.floor(step / 2 ** 32));
  counter.setUint32(4, step % 2 ** 32);
  const key = await crypto.subtle.importKey("raw", secret as Uint8Array<ArrayBuffer>, { name: "HMAC", hash }, false, ["sign"]);
  const mac = new DataView(await crypto.subtle.sign("HMAC", key, counter.buffer));
  // The last four bits say where in the result the code is taken from (RFC 4226).
  const offset = mac.getUint8(mac.byteLength - 1) & 15;
  return String((mac.getUint32(offset) & 0x7fffffff) % 10 ** digits).padStart(digits, "0");
}

export const secondsLeft = (period: number, time: number) => period - (Math.floor(time / 1_000) % period);
