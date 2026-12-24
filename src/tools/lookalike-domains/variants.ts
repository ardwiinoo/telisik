import { parse } from "tldts";
import { decodeNames } from "@/tools/lookalike-characters/lookalikes";

export type Variant = { domain: string; how: string };

/** Keys next to each other on a QWERTY keyboard. */
const ROWS = ["1234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm"];
/** Characters and pairs that look alike in many fonts. */
const SHAPES: [string, string][] = [["o", "0"], ["l", "1"], ["l", "i"], ["i", "1"], ["i", "l"], ["m", "rn"], ["rn", "m"], ["w", "vv"], ["vv", "w"], ["d", "cl"], ["cl", "d"], ["g", "q"], ["q", "g"], ["e", "3"], ["s", "5"], ["a", "4"], ["b", "8"], ["0", "o"], ["1", "l"], ["u", "v"], ["v", "u"], ["n", "m"]];
/** Cyrillic letters that look the same. Registries refuse mixed names, so all letters have to be in here. */
const CYRILLIC: Record<string, string> = { a: "а", c: "с", d: "ԁ", e: "е", h: "һ", i: "і", j: "ј", l: "ӏ", o: "о", p: "р", q: "ԛ", s: "ѕ", w: "ԝ", x: "х", y: "у" };
const ACCENTS: Record<string, string> = { a: "á", e: "é", i: "í", o: "ó", u: "ú" };
const ENDINGS = ["com", "id", "co.id", "my.id", "web.id", "biz.id", "or.id", "net", "org", "co", "info", "biz", "xyz", "online", "site", "shop", "store", "app", "top", "click", "live", "link", "vip", "cc", "me", "io"];
/** Words that fake sites add to a name, in Indonesian and English. */
export const SCAM_WORDS = ["login", "secure", "verify", "verifikasi", "update", "promo", "hadiah", "undian", "klaim", "bonus", "gratis", "official", "resmi", "support", "help", "bantuan", "layanan", "cs", "care", "info", "online", "id", "indonesia", "app", "web", "my", "klik", "pay", "bank", "tarif", "blokir", "aktivasi", "akun", "account"];
const ADDED = ["login", "secure", "verifikasi", "promo", "hadiah", "official", "support", "layanan", "cs", "id", "online", "app"];

/** Every name is checked with one or two DNS questions, so their number is limited. */
export const MAX_VARIANTS = 220;

function neighbours(char: string): string[] {
  const row = ROWS.findIndex((keys) => keys.includes(char));
  if (row < 1) return [];
  const at = ROWS[row].indexOf(char);
  return [ROWS[row][at - 1], ROWS[row][at + 1]].filter(Boolean);
}

/** Names that could be mistaken for this registered domain, the likeliest first. */
export function variantsOf(domain: string): Variant[] {
  const { domainWithoutSuffix, publicSuffix: ending } = parse(domain, { allowPrivateDomains: false });
  if (!domainWithoutSuffix || !ending) return [];
  // An international name is changed in the letters people see, not in its xn-- form.
  const name = decodeNames(domainWithoutSuffix);
  const found = new Map<string, string>();
  const add = (label: string, how: string, suffix = ending) => {
    if (!label || label === "-" || /^-|-$|^..--/.test(label)) return;
    let host: string;
    try {
      host = new URL(`http://${label}.${suffix}`).hostname;
    } catch {
      return;
    }
    if (host.split(".")[0].length <= 63 && host !== domain && !found.has(host)) found.set(host, how);
  };

  for (const suffix of ENDINGS) add(name, "other ending", suffix);
  for (const word of ADDED) {
    add(`${name}-${word}`, `adds "${word}"`);
    add(`${name}${word}`, `adds "${word}"`);
  }
  for (const word of ["my", "klik", "www", "login"]) add(`${word}${name}`, `adds "${word}"`);

  if (!name.startsWith("xn--")) {
    const each = (change: (char: string, index: number) => void) => [...name].forEach(change);
    const replaced = (index: number, length: number, text: string) => name.slice(0, index) + text + name.slice(index + length);
    each((_, i) => add(replaced(i, 1, ""), "a character missing"));
    each((char, i) => name[i + 1] && add(replaced(i, 2, name[i + 1] + char), "two characters swapped"));
    for (const [from, to] of SHAPES)
      for (let i = name.indexOf(from); i >= 0; i = name.indexOf(from, i + 1)) add(replaced(i, from.length, to), `"${to}" for "${from}"`);
    if ([...name].every((char) => CYRILLIC[char] ?? /[\d-]/.test(char))) add([...name].map((char) => CYRILLIC[char] ?? char).join(""), "Cyrillic letters");
    each((char, i) => ACCENTS[char] && add(replaced(i, 1, ACCENTS[char]), `"${ACCENTS[char]}" for "${char}"`));
    each((char, i) => add(replaced(i, 1, char + char), "a character doubled"));
    if (name.includes("-")) add(name.replaceAll("-", ""), "without hyphens");
    each((_, i) => i > 0 && add(`${name.slice(0, i)}-${name.slice(i)}`, "a hyphen added"));
    each((char, i) => neighbours(char).forEach((key) => add(replaced(i, 1, key), "a wrong key")));
  }
  return Array.from(found, ([host, how]) => ({ domain: host, how })).slice(0, MAX_VARIANTS);
}
