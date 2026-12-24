import type { Sign } from "./types";

// Job offers come in Indonesian, English, or both at once. The patterns run on one
// sentence at a time and only repeat over a limited length, so long texts stay fast.

const MAX_SENTENCE = 600;
const MAX_QUOTES = 3;

/** Sentences, cut again where a contrast starts: "free of charge, only transfer the uniform fee". */
export function splitSentences(text: string): string[] {
  return text
    .split(/\n+|(?<!\brp\.)(?<=[.!?;])\s+|,?\s+(?=(?:tetapi|tapi|namun|hanya|cuma|kecuali|but|however|except|only)\b)/i)
    .map((sentence) => sentence.trim().slice(0, MAX_SENTENCE))
    .filter(Boolean);
}

const PURPOSE = "seragam|administrasi|admin|adm|pelatihan|training|registrasi|pendaftaran|medical(?: check ?up)?|mcu|tes kesehatan|tiket|travel|akomodasi|penginapan|jaminan|materai|id ?card|kartu|berkas|interview|wawancara|seleksi|rekrutmen|perlengkapan|modul|sertifikat";
const PAYMENT = [
  // "biaya seragam", "uang untuk jaminan"
  new RegExp(`\\b(?:biaya|uang|dana|ongkos)\\s+(?:\\S{1,15}\\s+){0,2}(?:${PURPOSE})\\b`, "i"),
  /\b(?:registration|training|processing|application|administration|administrative|admin|uniform|visa|equipment|onboarding|background check|security|medical|starter kit)\s+(?:fee|deposit|cost|payment|charge)s?\b/i,
  /\b(?:deposit|top ?up|isi saldo|modal awal)\b.{0,60}\b(?:tugas|misi|task|tasks|mission|order|komisi|commission|akun|account)\b/i,
  /\b(?:tugas|misi|task|tasks|mission)\b.{0,60}\b(?:deposit|top ?up|isi saldo)\b/i,
];
/** A transfer of an amount. Pay can be described in the same words, so it only counts without a word for pay. */
const TRANSFER = /\b(?:transfer|tf|bayar|membayar|setor|menyetor|kirim uang|deposit|send|pay)\b.{0,50}(?:\brp\.?\s?\d|\bidr\s?\d|\$\s?\d|\b\d[\d.,]*\s?(?:rb|ribu|k|jt|juta)\b|\bke rekening\b)/i;
const PAY_WORD = /\b(?:gaji|upah|salary|salaries|wage|wages|penghasilan|pendapatan|income|honor|komisi|commission|thp|bayaran|earn|we (?:will )?pay|kami (?:akan )?(?:bayar|transfer))\b/i;

const COST = "(?:biaya|uang|bayar|membayar|pembayaran|transfer|mentransfer|deposit|pungutan|fee|fees|payment|payments|cost|costs|charge|money)";
/** "tidak ada biaya", but not "tidak perlu pengalaman, biaya admin 50rb": the denial must be about the cost. */
const DENIED = new RegExp(
  [
    "\\btidak\\s+(?:[^\\s,]+\\s+){0,2}(?:dipungut|memungut|dikenakan|mengenakan|dibebankan)\\b",
    `\\b(?:tidak|tanpa|bebas|jangan|never|not|don't|doesn't|won't|no|without|zero)\\s+(?:[^\\s,]+\\s+){0,5}${COST}\\b`,
    "\\b(?:hati-hati|waspada|waspadalah|beware)\\b",
    "\\bfees?\\b.{0,15}\\bfree\\b",
  ].join("|"),
  "i",
);
const COVERED = /\bditanggung\s+(?:\S+\s+){0,2}(?:perusahaan|kantor|kami|pt)\b|\b(?:perusahaan|kami)\s+(?:akan\s+)?menanggung\b|\b(?:covered|paid)\s+by\s+(?:the\s+|our\s+)?(?:company|employer|us)\b|\b(?:company|employer|we)\s+(?:will\s+)?(?:covers?|pays?\s+for)\b/i;
/** "Tunjangan: biaya pelatihan" is a benefit, unless the applicant has to transfer an amount. */
const BENEFIT = /\b(?:tunjangan|benefits?|fasilitas|allowances?)\b/i;

function requestsForPayment(sentences: string[]): string[] {
  return sentences.filter((sentence) => {
    if (DENIED.test(sentence) || COVERED.test(sentence)) return false;
    const isTransfer = TRANSFER.test(sentence);
    if (PAYMENT.some((pattern) => pattern.test(sentence))) return isTransfer || !BENEFIT.test(sentence);
    return isTransfer && !PAY_WORD.test(sentence);
  });
}

const NO_EXPERIENCE = /\b(?:tanpa pengalaman|(?:tidak|tak|gak|ga) (?:perlu|butuh|harus) (?:\S+ )?pengalaman|pengalaman tidak (?:wajib|perlu|diperlukan|diutamakan)|semua (?:jurusan|lulusan|pendidikan|kalangan)|tanpa ijazah|min(?:imal|\.)?\s?(?:pendidikan )?(?:sd|smp|sma|smk)|(?:lulusan|pendidikan) (?:sd|smp|sma|smk)|no (?:prior )?(?:experience|degree)|without experience)\b/i;
const HAS_AMOUNT = /(\brp\.?\s?|\bidr\s?)?(\d{1,3}(?:[.,]\d{3}){1,3}|\d{1,9}(?:[.,]\d{1,2})?)\s?(juta|jt|million|mio|ribu|rb|k)?\b/gi;
const SCALE: Record<string, number> = { juta: 1e6, jt: 1e6, million: 1e6, mio: 1e6, ribu: 1e3, rb: 1e3, k: 1e3 };
const PERIODS: [RegExp, days: number][] = [
  [/(?:\/|per\s?|se)(?:jam|hour)\b|\bhourly\b/i, 1 / 8],
  [/(?:\/|per\s?|se)(?:hari|day)\b|\b(?:harian|daily)\b/i, 1],
  [/(?:\/|per\s?|se)(?:minggu|week)\b|\b(?:mingguan|weekly)\b/i, 5],
];
const DAYS_PER_MONTH = 22;
/** Our own estimates, well above usual pay in Indonesia for such work. */
export const HIGH_DAILY = 1_000_000;
export const HIGH_MONTHLY = 15_000_000;

/** Amounts in rupiah. A number counts only with "Rp" in front or a unit behind it. */
function amounts(sentence: string): number[] {
  return Array.from(sentence.matchAll(HAS_AMOUNT)).flatMap(([, currency, digits, unit]) => {
    if (!currency && !unit) return [];
    const isGrouped = /^\d{1,3}(?:[.,]\d{3})+$/.test(digits) && !unit;
    const number = isGrouped ? Number(digits.replace(/[.,]/g, "")) : Number(digits.replace(",", "."));
    return [number * (unit ? SCALE[unit.toLowerCase()] : 1)];
  });
}

function unlikelyPay(sentences: string[]): string[] {
  const needsNoExperience = sentences.some((sentence) => NO_EXPERIENCE.test(sentence));
  return sentences.filter((sentence) => {
    if (!PAY_WORD.test(sentence)) return false;
    const highest = Math.max(0, ...amounts(sentence));
    const days = PERIODS.find(([pattern]) => pattern.test(sentence))?.[1];
    if (days && highest / days >= HIGH_DAILY) return true;
    return needsNoExperience && (days ? (highest / days) * DAYS_PER_MONTH : highest) >= HIGH_MONTHLY;
  });
}

const mentions = (sentences: string[], app: string) => {
  const denied = new RegExp(`\\b(?:tidak|never|not|don't|jangan|bukan)\\b.{0,60}(?:${app})`, "i");
  const mentioned = new RegExp(app, "i");
  return sentences.filter((sentence) => mentioned.test(sentence) && !denied.test(sentence));
};

/** Signs that show in the wording itself. */
export function checkText(text: string): Sign[] {
  const sentences = splitSentences(text);
  const signs: Omit<Sign, "quotes">[] = [];
  const quotes: string[][] = [];
  const add = (found: string[], sign: Omit<Sign, "quotes">) => {
    if (found.length === 0) return;
    signs.push(sign);
    quotes.push([...new Set(found)].slice(0, MAX_QUOTES));
  };

  add(requestsForPayment(sentences), {
    id: "payment",
    strength: "strong",
    title: "Asks you to pay",
    detail: "Real employers do not charge applicants, not for uniforms, training, travel or a deposit, also not when they promise to pay it back.",
  });
  add(unlikelyPay(sentences), {
    id: "salary",
    strength: "medium",
    title: "Pay looks too high",
    detail: "The pay is far above what is usual for such work. The limit is our own estimate, so compare it with similar jobs.",
  });
  add(mentions(sentences, "\\btelegram\\b|\\bt\\.me\\/"), {
    id: "telegram",
    strength: "medium",
    title: "Recruits through Telegram",
    detail: "Accounts there are easy to make and to throw away. Fake offers with paid tasks usually run through it.",
  });
  add(mentions(sentences, "\\bwhats ?app\\b|\\bwa\\b"), {
    id: "whatsapp",
    strength: "weak",
    title: "Recruits through WhatsApp",
    detail: "Many honest small businesses do this too. Check that the number is on the company's official website.",
  });
  return signs.map((sign, index) => ({ ...sign, quotes: quotes[index] }));
}
