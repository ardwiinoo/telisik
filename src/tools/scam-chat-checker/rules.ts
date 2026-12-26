import { rate, splitSentences, strongestFirst, type Risk, type Sign } from "@/lib/signs";
import { checkAddresses, findAddresses } from "@/tools/job-offer-checker/address-rules";
import { checkText } from "@/tools/job-offer-checker/text-rules";
import { findImitation } from "@/tools/lookalike-domains/brands";

// Fixed rules for messages in Indonesian and English. The patterns run on one sentence at a time and
// only repeat over a limited length, so long texts stay fast.

type Rule = Omit<Sign, "quotes"> & { patterns: RegExp[]; /** The sentence is harmless when this matches too. */ unless?: RegExp };

const MAX_QUOTES = 3;
/** "Never share your code" is good advice. "Don't worry, send your code" is not. */
const WARNING = /\b(?:(?:jangan|dilarang|tidak (?:pernah|akan)|tak pernah|never|do not|don't|won't|will not)(?!\s+(?:khawatir|takut|ragu|lupa|sampai|cemas|panik|worry|forget|hesitate|panic))|waspada|waspadalah|hati-hati|rahasiakan|beware|be careful)\b[^,.;!?]{0,70}$/i;

const SECRET = "(?:kode\\s+)?(?:otp|pin|cvv|cvc|m-?pin|token)\\b|kode\\s+(?:verifikasi|rahasia|sms|akses|aktivasi|\\d\\s*(?:digit|angka))|(?:password|kata sandi)\\b|(?:verification|security|one-time|login|6-digit|six-digit)\\s+(?:code|passcode)";
const GIVE = "kirim(?:kan)?|kirimin|sebut(?:kan)?|sebutin|beri(?:kan|tahu)?|kasih(?:kan)?|bagi(?:kan)?|infokan|masukkan|isi(?:kan)?|minta|teruskan|forward|send|share|give|tell|provide|enter|read out|need";
const MONEY = "(?:rp\\.?\\s?\\d|idr\\s?\\d|\\$\\s?\\d|\\b\\d[\\d.,]*\\s?(?:rb|ribu|k|jt|juta)\\b|uang|dana|saldo|pulsa|money)";
const PAY = "(?:transfer|tf|kirim|bayar(?:kan)?|setor|deposit|top ?up|isi|send|pay)";

const PAY_VERB = "(?:di)?(?:transfer|bayar(?:kan)?|setor(?:kan)?)|tf|pembayaran|kirim(?:kan)?\\s+(?:uang|dana|saldo|rp)|pay|send (?:the )?money";
const HURRY = "segera|secepatnya|cepetan|buruan|sekarang juga|sebelum (?:jam|pukul)|hari ini juga|immediately|right now|asap";
/** A message that is about work, where a fee means something else than in a shop. */
const ABOUT_WORK = /\b(?:loker|lowongan|pekerjaan|kerja|karyawan|pelamar|melamar|lamaran|interview|wawancara|hrd|rekrutmen|recruitment|job|vacancy|applicants?|hiring)\b/i;

const RULES: Rule[] = [
  {
    id: "code", strength: "strong", title: "Asks for a code, PIN or password",
    detail: "No bank, shop or government office asks for this, also not to cancel something. Whoever has it can take over your account.",
    patterns: [new RegExp(`\\b(?:${GIVE})\\b.{0,50}\\b(?:${SECRET})`, "i"), new RegExp(`\\b(?:${SECRET}).{0,40}\\b(?:${GIVE})\\b(?!.{0,20}\\b(?:pada|di aplikasi|to your phone)\\b)`, "i")],
    unless: /\b(?:kode (?:otp|verifikasi)(?: anda)?(?: adalah)?:?\s*\d{4,8}|(?:code is|is your)\b)/i,
  },
  {
    id: "app-file", strength: "strong", title: "Wants you to install a file",
    detail: "Invitations, receipts, parcels and fines are never apps. Such a file reads your text messages, and with them the codes of your bank.",
    patterns: [/\S\.apk\b/i, /\b(?:install|pasang|unduh|download)\b.{0,60}\b(?:apk|file (?:ini|berikut|di atas|terlampir)|lampiran|attachment)\b/i],
  },
  {
    id: "remote", strength: "strong", title: "Wants to see or control your screen",
    detail: "With such an app someone else can use your phone or computer, including your banking app.",
    patterns: [/\b(?:anydesk|teamviewer|quicksupport|rustdesk|airdroid)\b/i, /\b(?:bagikan|berbagi|share|sharing)\s+(?:layar|(?:your |the )?screen)\b/i],
  },
  {
    id: "advance-fee", strength: "strong", title: "Asks for money before you get something",
    detail: "Prizes, loans, refunds and parcels do not need a payment first. After the first payment, another one follows.",
    patterns: [
      new RegExp(`\\b(?:biaya|pajak|ongkos)\\s+(?:administrasi|admin|pencairan|penebusan|hadiah|undian|pengiriman hadiah|aktivasi|penjaminan|bea cukai|materai|asuransi)\\b.{0,80}(?:${MONEY}|\\b(?:transfer|bayar|dulu|terlebih dahulu)\\b)`, "i"),
      new RegExp(`\\b${PAY}\\b.{0,60}\\b(?:biaya|pajak)\\s+(?:administrasi|admin|pencairan|penebusan|hadiah|undian|aktivasi|penjaminan|bea cukai|asuransi)\\b`, "i"),
      /\b(?:pay|send|transfer)\b.{0,50}\b(?:release|customs|processing|clearance|unlock|activation|claim)\s+(?:fee|charge|tax)\b/i,
    ],
  },
  {
    id: "pay-now", strength: "medium", title: "Hurries you to pay",
    detail: "Whoever hurries you does not want you to check. Wait, and ask the person or company through a number you already had.",
    patterns: [
      new RegExp(`\\b(?:${HURRY})\\b.{0,40}\\b(?:${PAY_VERB})\\b`, "i"),
      new RegExp(`\\b(?:${PAY_VERB})\\b.{0,40}\\b(?:${HURRY})\\b`, "i"),
      /\bcepat(?:an)?\s+(?:transfer|tf|bayar|kirim(?:kan)?\s+(?:uang|dana))\b/i,
      /\b(?:transfer|tf|bayar|setor)\s+(?:dulu\s+)?sekarang\b/i,
      /\b(?:harus|harap|wajib|must)\b.{0,20}\b(?:transfer|ditransfer|bayar|dibayar(?:kan)?|setor|pay|paid)\b.{0,30}\b(?:hari ini|today)\b/i,
    ],
    // Money that was already sent, or that someone else will send.
    unless: /\b(?:sudah|udah|telah|already|(?:kami|saya|aku|we|i)(?:'ll| will| akan)?\s+(?:segera\s+)?(?:transfer|bayar|kirim|pay|send))\b/i,
  },
  {
    id: "investment", strength: "strong", title: "Promises a sure profit",
    detail: "Every investment can lose money. A promise of a fixed high return is how fake investments and money games begin. Check the company with the OJK.",
    patterns: [/\b(?:profit|untung|keuntungan|cuan|return|hasil|income)\b.{0,30}\b(?:pasti|dijamin|tanpa ri[sz]iko|guaranteed|risk[- ]free)\b/i, /\b(?:pasti|dijamin|guaranteed|risk[- ]free)\b.{0,20}\b(?:profit|untung|cuan|return)/i, /\b\d{1,3}\s?%\s*(?:per|\/|se)\s?(?:hari|minggu|day|week)\b/i, /\b(?:modal|deposit|invest\w*)\b.{0,40}\b(?:jadi|menjadi|dapat|become|get)\b.{0,20}\d.{0,40}\b(?:hari|jam|days?|hours?)\b/i],
    unless: /\b(?:diskon|discount|cashback|bunga pinjaman)\b/i,
  },
  {
    id: "paid-tasks", strength: "medium", title: "Offers money for easy tasks",
    detail: "First small amounts are paid for likes or reviews. Then you have to deposit money for bigger tasks, and it never comes back.",
    patterns: [/\b(?:like|follow|subscribe|ulasan|rating|review|tugas|misi|tasks?)\b.{0,80}\b(?:komisi|dibayar|bayaran|penghasilan|commission|paid|earn|gaji harian)\b/i, /\b(?:komisi|dibayar|penghasilan|commission|earn)\b.{0,80}\b(?:like|follow|subscribe|ulasan|tugas|misi|tasks)\b/i],
  },
  {
    id: "prize", strength: "medium", title: "You won something",
    detail: "You cannot win a draw you did not enter. Look for the promotion on the official site of the company.",
    patterns: [/\b(?:selamat|anda|kamu|nomor (?:anda|hp))\b.{0,60}\b(?:pemenang|memenangkan|menang|(?:men)?dapat(?:kan)?|terpilih|berhak)\b.{0,60}\b(?:hadiah|undian|bonus|voucher|motor|mobil|uang|rp|saldo|giveaway)\b/i, /\b(?:congratulations|you(?:'ve| have)?)\b.{0,40}\b(?:won|been selected|winner)\b/i, /\bklaim\b.{0,20}\b(?:hadiah|bonus|saldo)\b/i],
  },
  {
    id: "threat", strength: "medium", title: "Threatens or hurries you",
    detail: "Pressure keeps you from thinking and from asking someone. Take your time, and call the official number yourself.",
    patterns: [
      /\b(?:akun|rekening|kartu|nomor|account|card|paket|listrik)\b.{0,60}\b(?:diblokir|dibekukan|ditutup|dinonaktifkan|ditangguhkan|hangus|diputus|terblokir|blocked|suspended|closed|deactivated|locked)\b/i,
      /\b(?:dalam|within)\s+(?:waktu\s+)?(?:\d+\s?x\s?)?\d+\s?(?:jam|menit|hours?|minutes)\b/i,
      /\b(?:surat (?:penangkapan|panggilan)|terlibat (?:kasus|pencucian)|ditangkap|dipidana|arrest warrant|money laundering|legal action)\b/i,
      /\b(?:sekarang juga|hari ini juga|segera (?:konfirmasi|klik|verifikasi|hubungi)|immediately|right now|act now|urgent)\b/i,
    ],
  },
  {
    id: "tariff", strength: "medium", title: "Says that a bank changes its fees",
    detail: "A known trick: you get a form to refuse the new fee, and the form asks for your login. Banks announce fees in their app and on their site.",
    patterns: [/\b(?:tarif|biaya)\b.{0,50}\b(?:transfer|transaksi|admin|bulanan)\b.{0,80}\b(?:perubahan|berubah|menjadi|baru|150\.?000|per bulan)\b/i, /\b(?:perubahan|penyesuaian)\s+(?:tarif|biaya)\b/i],
  },
  {
    id: "new-number", strength: "medium", title: "Someone you know with a new number",
    detail: "Call the old number, or ask something only that person knows. A photo and a name prove nothing.",
    patterns: [/\b(?:ini|nih|this is)\b.{0,30}\b(?:nomor|no|number)\s*(?:wa|hp|whatsapp)?\s*(?:baru|new)\b/i, /\b(?:nomor|no|hp|number)\s*(?:wa|hp|whatsapp)?\s*(?:ku|saya|mama|papa|aku)?\s*(?:yang\s+)?(?:baru|ganti|rusak|hilang)\b/i, /\b(?:ganti|new)\s+(?:nomor|phone number|number)\b/i, /\bmy (?:phone|old phone) (?:is )?(?:broke|broken|lost)\b/i],
  },
  {
    id: "money", strength: "medium", title: "Asks for money",
    detail: "Confirm it by calling the person on a number you already had. Look the account up on cekrekening.id first.",
    patterns: [
      new RegExp(`\\b(?:tolong|mohon|minta tolong|bisa|boleh|please|can you|could you)\\b.{0,50}\\b${PAY}\\b.{0,50}${MONEY}`, "i"),
      new RegExp(`\\b(?:pinjam|pinjem|minjem|borrow|lend me)\\b.{0,30}${MONEY}`, "i"),
      /\b(?:transfer|tf|kirim|bayar)\b.{0,40}\bke\s+(?:rekening|rek|no(?:mor)?\s?rek)\b/i,
      /\b(?:gift cards?|voucher (?:google|steam|itunes)|kode voucher)\b.{0,40}\b(?:beli|kirim|foto|buy|send|photo)\b|\b(?:beli|kirim|buy|send)\b.{0,30}\b(?:gift cards?|voucher (?:google|steam|itunes))\b/i,
    ],
  },
  {
    id: "wrong-transfer", strength: "medium", title: "Says money was sent to you by mistake",
    detail: "Do not send it back yourself. Ask your own bank to reverse it. The money can come from another victim or from a loan in your name.",
    patterns: [/\bsalah\s+(?:transfer|kirim|tf)\b/i, /\b(?:sent|transferred)\b.{0,40}\b(?:by mistake|accidentally|by accident)\b/i],
  },
  {
    id: "secret", strength: "medium", title: "Wants you to tell nobody",
    detail: "Someone who asks for this knows that others would warn you. Talk to someone you trust.",
    patterns: [/\bjangan\b.{0,20}\b(?:bilang|cerita|kasih tau|beritahu|beri tahu)\b.{0,30}\b(?:siapa|orang|keluarga|bank|teman|suami|istri)\b/i, /\b(?:don't|do not)\s+tell\s+(?:anyone|your|the bank)\b/i, /\bkeep (?:this|it) (?:a )?(?:secret|between us)\b/i],
    // "Jangan beritahu kode ini kepada siapa pun" is what real companies write.
    unless: new RegExp(`\\b(?:${SECRET}|kode|code)`, "i"),
  },
  {
    id: "loan", strength: "medium", title: "Offers a quick loan",
    detail: "Illegal lenders advertise like this and later threaten the people in your contacts. Licensed ones may not write to you about loans without your consent.",
    patterns: [/\b(?:pinjaman|dana tunai|kredit|loan)\b.{0,60}\b(?:tanpa (?:jaminan|agunan|bi checking|survei|survey)|langsung cair|cepat cair|proses cepat|bunga rendah|no collateral|instant approval)\b/i],
  },
  {
    id: "other-app", strength: "weak", title: "Moves the talk elsewhere",
    detail: "Outside the app of a shop or bank nobody checks along, and you lose its protection.",
    patterns: [/\b(?:lanjut|chat|hubungi|pindah|kontak|contact|message|continue)\b.{0,40}\b(?:telegram|whats ?app|wa|line)\b/i, /\b(?:wa\.me|t\.me)\//i, /\b(?:transaksi|bayar|transfer)\b.{0,20}\b(?:di ?luar|tanpa)\s+(?:aplikasi|shopee|tokopedia|lazada)\b/i],
  },
];

const LINK_SIGNS: Record<string, Omit<Sign, "id" | "strength" | "quotes">> = {
  "app-file": { title: "Links to an app outside the app store", detail: "Do not install it. Such apps can read your messages, including bank codes." },
  "ip-link": { title: "Links to a number instead of a name", detail: "Companies use a domain name. A bare IP address hides who runs the site." },
  lookalike: { title: "Uses letters that imitate another name", detail: "Letters from another alphabet make this address look like a different one." },
  "site-builder": { title: "Links to a free website", detail: "Anyone can make a page there in minutes under any name. Banks and shops use their own domain." },
  "short-link": { title: "Uses a short link", detail: "It hides where it leads. Open it with Short Link Expander first." },
};

export type ChatResult = { risk: Risk; signs: Sign[]; /** Links to look at more closely. */ links: string[] };

function matches({ patterns, unless }: Rule, sentence: string): boolean {
  if (unless?.test(sentence)) return false;
  return patterns.some((pattern) => {
    const found = pattern.exec(sentence);
    return found !== null && !WARNING.test(sentence.slice(0, found.index));
  });
}

export function checkChat(text: string): ChatResult {
  const sentences = splitSentences(text);
  const signs: Sign[] = RULES.flatMap((rule) => {
    const quotes = [...new Set(sentences.filter((sentence) => matches(rule, sentence)))].slice(0, MAX_QUOTES);
    const { id, strength, title, detail } = rule;
    return quotes.length > 0 ? [{ id, strength, title, detail, quotes }] : [];
  });

  if (ABOUT_WORK.test(text) && !signs.some(({ id }) => id === "advance-fee")) signs.push(...checkText(text).filter(({ id }) => id === "payment"));

  const addresses = findAddresses({ text, link: "", email: "" });
  for (const sign of checkAddresses({ ...addresses, emails: [] })) {
    if (LINK_SIGNS[sign.id] && !signs.some(({ id }) => id === sign.id)) signs.push({ ...sign, ...LINK_SIGNS[sign.id] });
  }
  for (const { text: link, url } of addresses.links) {
    const imitation = findImitation(url.hostname);
    if (imitation)
      signs.push({ id: `imitation-${link}`, strength: "strong", title: `Links to an imitation of ${imitation.name}`, detail: `The official address is ${imitation.official}. This link goes somewhere else.`, quotes: [link] });
  }
  return { risk: rate(signs), signs: strongestFirst(signs), links: addresses.links.map(({ url }) => url.href).slice(0, 5) };
}
