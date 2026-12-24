import { InputError, type TextResult } from "@/lib/text-tool";

type Kind = { value: string; note?: string };

/** Hashes that say what they are. `length` is what a complete one has. */
const PREFIXED: { start: RegExp; name: string; length?: number; cost?: string }[] = [
  { start: /^\$2[abxy]?\$(\d\d)\$/, name: "bcrypt", length: 60, cost: "cost" },
  { start: /^\$argon2(?:id|i|d)\$/, name: "Argon2" },
  { start: /^\$y\$/, name: "yescrypt" },
  { start: /^\$7\$/, name: "scrypt" },
  { start: /^\$6\$(?:rounds=(\d+)\$)?/, name: "SHA-512 crypt, used by Linux", cost: "rounds" },
  { start: /^\$5\$(?:rounds=(\d+)\$)?/, name: "SHA-256 crypt, used by Linux", cost: "rounds" },
  { start: /^\$1\$/, name: "MD5 crypt, used by old Linux systems" },
  { start: /^\$apr1\$/, name: "Apache MD5, used in .htpasswd files" },
  { start: /^\$[PH]\$/, name: "phpass, used by WordPress and phpBB", length: 34 },
  { start: /^\$wp\$2y\$(\d\d)\$/, name: "WordPress bcrypt", cost: "cost" },
  { start: /^\$pbkdf2-sha(?:1|256|512)\$(\d+)\$/, name: "PBKDF2, written by Passlib", cost: "rounds" },
  { start: /^pbkdf2_sha(?:1|256)\$(\d+)\$/, name: "PBKDF2, written by Django", cost: "rounds" },
  { start: /^\{SSHA\}/i, name: "Salted SHA-1, used by LDAP" },
  { start: /^\{SHA\}/i, name: "SHA-1, used by LDAP" },
];

/** Hexadecimal hashes only differ in length, so each length has several candidates, most likely first. */
const BY_LENGTH: Record<number, Kind[]> = {
  8: [{ value: "CRC-32", note: "a checksum, not a hash" }, { value: "Adler-32", note: "a checksum, not a hash" }],
  16: [{ value: "MySQL before 4.1" }, { value: "Half of an MD5" }],
  32: [{ value: "MD5" }, { value: "NTLM", note: "Windows passwords" }, { value: "MD4" }, { value: "LM", note: "old Windows passwords" }],
  40: [{ value: "SHA-1", note: "also Git commits" }, { value: "RIPEMD-160" }],
  56: [{ value: "SHA-224" }, { value: "SHA3-224" }, { value: "SHA-512/224" }],
  64: [{ value: "SHA-256" }, { value: "SHA3-256" }, { value: "BLAKE2s" }, { value: "BLAKE3" }, { value: "Keccak-256", note: "used by Ethereum" }],
  96: [{ value: "SHA-384" }, { value: "SHA3-384" }],
  128: [{ value: "SHA-512" }, { value: "SHA3-512" }, { value: "BLAKE2b" }, { value: "Whirlpool" }],
};

export function identifyHash(input: string): TextResult {
  const hash = input.trim();
  if (!hash) throw new InputError("Enter a hash.");
  if (/\s/.test(hash)) throw new InputError("Enter one hash at a time, without spaces.");
  return { lists: [{ title: "Possible kinds", what: "kind", items: findKinds(hash) }] };
}

function findKinds(hash: string): Kind[] {
  for (const { start, name, length, cost } of PREFIXED) {
    const match = start.exec(hash);
    if (!match) continue;
    const notes = [
      match[1] && `${cost} ${Number(match[1])}`,
      length && hash.length !== length && `not complete: it should have ${length} characters`,
    ].filter(Boolean);
    return [{ value: name, note: notes.join(", ") || undefined }];
  }
  if (/^\*[0-9a-f]{40}$/i.test(hash)) return [{ value: "MySQL 4.1 or newer" }];
  const kinds = /^[0-9a-f]+$/i.test(hash) && BY_LENGTH[hash.length];
  if (kinds) return kinds;
  throw new InputError(`No common hash looks like this one, with its ${hash.length} characters. Check that it is complete. It may also be encoded text, such as Base64.`);
}
