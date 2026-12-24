export const SETS = {
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?/",
} as const;
export type SetName = keyof typeof SETS;

export const MIN_LENGTH = 8;
export const MAX_LENGTH = 64;

export type Options = { length: number; sets: SetName[]; avoidLookalikes: boolean };

const LOOKALIKES = /[l1IO0]/g;

const alphabets = ({ sets, avoidLookalikes }: Options) =>
  sets.map((name) => (avoidLookalikes ? SETS[name].replace(LOOKALIKES, "") : SETS[name]));

/** Picks an index without the bias a plain modulo would add. */
function randomIndex(size: number): number {
  const limit = 256 - (256 % size);
  const byte = new Uint8Array(1);
  do crypto.getRandomValues(byte);
  while (byte[0] >= limit);
  return byte[0] % size;
}

export function generatePassword(options: Options): string {
  const parts = alphabets(options);
  const all = parts.join("");
  if (!all) throw new Error("Choose at least one set");
  // Redrawing the whole password keeps every valid one equally likely.
  for (;;) {
    const password = Array.from({ length: options.length }, () => all[randomIndex(all.length)]).join("");
    if (parts.every((part) => [...password].some((c) => part.includes(c)))) return password;
  }
}

export const strengthBits = (options: Options) =>
  Math.floor(options.length * Math.log2(alphabets(options).join("").length));
