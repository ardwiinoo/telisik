import { parse } from "tldts";
import { decodeNames, inspect } from "@/tools/lookalike-characters/lookalikes";
import { SCAM_WORDS } from "./variants";

/** Every official domain was opened and looked up on this date. */
export const CHECKED_ON = "24 December 2026";

type Brand = {
  name: string;
  /** Its name as it appears in a domain. */
  word: string;
  /** Its own domains, the main one first. */
  official: string[];
  /** Also an ordinary word or a short one, so it only counts next to a word that scams use. */
  common?: true;
  /** Has a domain in many countries, such as google.de. */
  abroad?: true;
};

const BRANDS: Brand[] = [
  { name: "BCA", word: "bca", official: ["bca.co.id", "klikbca.com"], common: true },
  { name: "Bank Mandiri", word: "bankmandiri", official: ["bankmandiri.co.id"] },
  { name: "Bank Mandiri", word: "mandiri", official: ["bankmandiri.co.id"], common: true },
  { name: "BRI", word: "bri", official: ["bri.co.id"], common: true },
  { name: "BNI", word: "bni", official: ["bni.co.id"], common: true },
  { name: "BTN", word: "btn", official: ["btn.co.id"], common: true },
  { name: "Bank Syariah Indonesia", word: "bankbsi", official: ["bankbsi.co.id"] },
  { name: "CIMB Niaga", word: "cimbniaga", official: ["cimbniaga.co.id"] },
  { name: "Bank Danamon", word: "danamon", official: ["danamon.co.id"] },
  { name: "Permata Bank", word: "permatabank", official: ["permatabank.com"] },
  { name: "Bank Jago", word: "jago", official: ["jago.com"], common: true },
  { name: "SeaBank", word: "seabank", official: ["seabank.co.id"], abroad: true },
  { name: "Jenius", word: "jenius", official: ["jenius.com"], common: true },
  { name: "Pegadaian", word: "pegadaian", official: ["pegadaian.co.id"] },
  { name: "DANA", word: "dana", official: ["dana.id"], common: true },
  { name: "OVO", word: "ovo", official: ["ovo.id"], common: true },
  { name: "GoPay", word: "gopay", official: ["gopay.co.id"] },
  { name: "LinkAja", word: "linkaja", official: ["linkaja.id"] },
  { name: "ShopeePay", word: "shopeepay", official: ["shopeepay.co.id"] },
  { name: "Tokopedia", word: "tokopedia", official: ["tokopedia.com"] },
  { name: "Shopee", word: "shopee", official: ["shopee.co.id", "shopeepay.co.id"], abroad: true },
  { name: "Lazada", word: "lazada", official: ["lazada.co.id"], abroad: true },
  { name: "Blibli", word: "blibli", official: ["blibli.com"] },
  { name: "Bukalapak", word: "bukalapak", official: ["bukalapak.com"] },
  { name: "Traveloka", word: "traveloka", official: ["traveloka.com"] },
  { name: "tiket.com", word: "tiket", official: ["tiket.com"], common: true },
  { name: "Gojek", word: "gojek", official: ["gojek.com"] },
  { name: "Grab", word: "grab", official: ["grab.com"], common: true },
  { name: "JNE", word: "jne", official: ["jne.co.id"], common: true },
  { name: "J&T Express", word: "jntexpress", official: ["jet.co.id"] },
  { name: "SiCepat", word: "sicepat", official: ["sicepat.com"] },
  { name: "Anteraja", word: "anteraja", official: ["anteraja.id"] },
  { name: "Pos Indonesia", word: "posindonesia", official: ["posindonesia.co.id"] },
  { name: "Telkomsel", word: "telkomsel", official: ["telkomsel.com"] },
  { name: "Smartfren", word: "smartfren", official: ["smartfren.com"] },
  { name: "PLN", word: "pln", official: ["pln.co.id"], common: true },
  { name: "Pertamina", word: "pertamina", official: ["pertamina.com"] },
  { name: "BPJS Kesehatan", word: "bpjs", official: ["bpjs-kesehatan.go.id"] },
  { name: "WhatsApp", word: "whatsapp", official: ["whatsapp.com", "whatsapp.net"] },
  { name: "Telegram", word: "telegram", official: ["telegram.org"], common: true },
  { name: "Google", word: "google", official: ["google.com"], abroad: true },
  { name: "Facebook", word: "facebook", official: ["facebook.com"] },
  { name: "Instagram", word: "instagram", official: ["instagram.com"] },
  { name: "Microsoft", word: "microsoft", official: ["microsoft.com"], abroad: true },
  { name: "Apple", word: "apple", official: ["apple.com"], common: true },
  { name: "Netflix", word: "netflix", official: ["netflix.com"] },
  { name: "PayPal", word: "paypal", official: ["paypal.com"], abroad: true },
  { name: "Amazon", word: "amazon", official: ["amazon.com"], common: true },
  { name: "TikTok", word: "tiktok", official: ["tiktok.com"] },
];

/** Only institutions that prove who they are get a name under these. */
const RESTRICTED = /(?:^|\.)(?:go|ac|sch|mil|desa)\.id$|(?:^|\.)(?:gov|edu|mil|int)(?:\.[a-z]{2})?$/;
const COUNTRY = /^(?:com?\.)?[a-z]{2}$/;
const DIGITS: Record<string, string> = { "0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "8": "b" };

const isOn = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);
/** One character missing, added, wrong or swapped with the next. */
export function isOneOff(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  const [restA, restB] = [a.slice(start), b.slice(start)];
  if (a.length === b.length) return restA.slice(1) === restB.slice(1) || (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2));
  return a.length > b.length ? restA.slice(1) === restB : restB.slice(1) === restA;
}

/** Cuts a name such as "klikbca" into the brand and the words around it. Null when anything else is left. */
function wordsAround(part: string, brand: string): string[] | null {
  const at = part.indexOf(brand);
  if (at < 0) return null;
  const around = [part.slice(0, at), part.slice(at + brand.length)].filter(Boolean);
  return around.every((word) => SCAM_WORDS.includes(word) || /^\d{1,4}$/.test(word)) ? around : null;
}

export type Imitation = { name: string; official: string };

/** The well-known organisation whose name a host carries without belonging to it. */
export function findImitation(host: string): Imitation | null {
  if (RESTRICTED.test(host) || BRANDS.some(({ official }) => official.some((domain) => isOn(host, domain)))) return null;
  const { publicSuffix, domainWithoutSuffix } = parse(host, { allowPrivateDomains: false });
  const before = publicSuffix ? host.slice(0, -publicSuffix.length - 1) : host;
  // "www.bca.co.id.example.com" shows a whole official address in front of its real one.
  const spelled = BRANDS.find(({ official }) => official.some((domain) => `.${host}`.includes(`.${domain}.`)));
  if (spelled) return { name: spelled.name, official: spelled.official[0] };

  // The official address itself, in letters that only look like it.
  const { plain: readAs, findings } = inspect(decodeNames(host));
  const copied = findings.length > 0 && BRANDS.find(({ official }) => official.some((domain) => isOn(readAs, domain)));
  if (copied) return { name: copied.name, official: copied.official[0] };

  const shown = inspect(decodeNames(before)).plain.normalize("NFD").replace(/\p{M}/gu, "");
  const parts = shown.split(/[.-]/).filter((part) => part && part !== "www");
  const plain = parts.map((part) => (/[a-z]/.test(part) ? part.replace(/[013458]/g, (digit) => DIGITS[digit]).replaceAll("vv", "w").replaceAll("rn", "m") : part));

  for (const { name, word, official, common, abroad } of BRANDS) {
    if (abroad && domainWithoutSuffix === word && COUNTRY.test(publicSuffix ?? "")) continue;
    const isFound = [parts, plain].some((list) =>
      list.some((part, index) => {
        const around = wordsAround(part, word);
        if (common) return around !== null && [...around, ...list.filter((_, other) => other !== index)].some((other) => SCAM_WORDS.includes(other));
        return around !== null || (word.length >= 8 && part.includes(word)) || (word.length >= 6 && isOneOff(part, word));
      }),
    );
    if (isFound) return { name, official: official[0] };
  }
  return null;
}
