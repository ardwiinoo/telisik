import { decodedResult, toBase64, toBytes } from "@/lib/bytes";
import { InputError, type TextResult } from "@/lib/text-tool";

/** Changes when the settings below do, so that old texts can still be recognised. */
const PREFIX = "telisik1.";
const SALT = 16;
const NONCE = 12;
const TAG = 16;
/** OWASP's recommendation for PBKDF2 with SHA-256. */
const ROUNDS = 600_000;

async function makeKey(password: string, salt: Uint8Array<ArrayBuffer>, use: "encrypt" | "decrypt") {
  const base = await crypto.subtle.importKey("raw", toBytes(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ROUNDS }, base, { name: "AES-GCM", length: 256 }, false, [use]);
}

function requirePassword(password: string) {
  if (!password) throw new InputError("Enter a password.");
}

export async function encrypt(text: string, password: string): Promise<TextResult> {
  requirePassword(password);
  const salt = crypto.getRandomValues(new Uint8Array(SALT));
  const nonce = crypto.getRandomValues(new Uint8Array(NONCE));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, await makeKey(password, salt, "encrypt"), toBytes(text)));
  const all = new Uint8Array(SALT + NONCE + sealed.length);
  all.set(salt);
  all.set(nonce, SALT);
  all.set(sealed, SALT + NONCE);
  return {
    notice: password.length < 12 ? { title: "This password is short", text: "Someone who has the encrypted text can try passwords without limit. Use a long one, such as four random words." } : undefined,
    values: [{ label: "Encrypted text", value: PREFIX + toBase64(all) }],
  };
}

export async function decrypt(input: string, password: string): Promise<TextResult> {
  const text = input.replace(/\s+/g, "");
  if (!text.startsWith(PREFIX)) throw new InputError(`This was not encrypted here. Such a text starts with "${PREFIX}".`);
  const body = text.slice(PREFIX.length);
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(body) || body.length % 4 !== 0) throw new InputError("This encrypted text is damaged or incomplete. Copy all of it again.");
  const all = Uint8Array.from(atob(body), (char) => char.charCodeAt(0));
  if (all.length <= SALT + NONCE + TAG) throw new InputError("This encrypted text is damaged or incomplete. Copy all of it again.");
  requirePassword(password);
  const key = await makeKey(password, all.slice(0, SALT), "decrypt");
  try {
    return decodedResult(new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(SALT, SALT + NONCE) }, key, all.slice(SALT + NONCE))));
  } catch {
    throw new InputError("This could not be decrypted. The password is wrong, or the encrypted text was changed.");
  }
}
