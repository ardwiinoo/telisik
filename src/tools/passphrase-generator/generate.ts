/**
 * English: the large list of the Electronic Frontier Foundation (CC BY 3.0 US).
 * Indonesian: a list by azophy of common words (CC BY 4.0), without short, foreign and unpleasant ones.
 */
export const SOURCES = {
  id: { label: "Indonesian", href: "https://github.com/azophy/id-wordlist", credit: "azophy, CC BY 4.0, shortened" },
  en: { label: "English", href: "https://www.eff.org/deeplinks/2016/07/new-wordlists-random-passphrases", credit: "Electronic Frontier Foundation, CC BY 3.0 US" },
};
export type Language = keyof typeof SOURCES;

export async function loadWords(language: Language): Promise<string[]> {
  const list = language === "id" ? await import("./words-id.json") : await import("./words-en.json");
  return list.default.split(" ");
}

export const SEPARATORS = [
  { id: "-", label: "Hyphen" },
  { id: " ", label: "Space" },
  { id: ".", label: "Dot" },
] as const;
export type Options = { words: number; separator: (typeof SEPARATORS)[number]["id"]; capitals: boolean; digit: boolean };
export const MIN_WORDS = 4;
export const MAX_WORDS = 10;

/** Picks an index without the bias a plain modulo would add. */
export function randomIndex(size: number): number {
  const limit = 2 ** 32 - (2 ** 32 % size);
  const value = new Uint32Array(1);
  do crypto.getRandomValues(value);
  while (value[0] >= limit);
  return value[0] % size;
}

export function generatePassphrase(list: string[], { words, separator, capitals, digit }: Options): string {
  const chosen = Array.from({ length: words }, () => list[randomIndex(list.length)]).map((word) => (capitals ? word[0].toUpperCase() + word.slice(1) : word));
  if (digit) chosen[randomIndex(words)] += randomIndex(10);
  return chosen.join(separator);
}

/** From the number of possible passphrases. Capitals and separators are no secret, so they add nothing. */
export const strengthBits = (listSize: number, { words, digit }: Options) => Math.floor(words * Math.log2(listSize) + (digit ? Math.log2(10 * words) : 0));
