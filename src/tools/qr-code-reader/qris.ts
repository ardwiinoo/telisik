// Payment codes follow the EMV Merchant-Presented QR format: pairs of a two-digit name and a
// two-digit length, some with more pairs inside. QRIS is the Indonesian form of it.

type Fields = Map<string, string>;

function readFields(text: string): Fields | null {
  const fields: Fields = new Map();
  for (let at = 0; at < text.length; ) {
    const head = /^(\d{2})(\d{2})/.exec(text.slice(at, at + 4));
    if (!head) return null;
    const value = text.slice(at + 4, at + 4 + Number(head[2]));
    if (value.length !== Number(head[2])) return null;
    fields.set(head[1], value);
    at += 4 + value.length;
  }
  return fields;
}

/** CRC-16/CCITT-FALSE, over everything up to and including the "6304" in front of it. */
export function checksum(text: string): string {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(text)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export type Payment = {
  isQris: boolean;
  isIntact: boolean;
  /** Made for one payment, with the amount in it. */
  isDynamic: boolean;
  merchant: string;
  city: string;
  amount: string | null;
  currency: string;
  /** Number that the national system gave the merchant. */
  merchantId: string | null;
  /** Reversed domain of the bank or wallet, such as ID.CO.BCA.WWW. */
  provider: string | null;
};

const CURRENCIES: Record<string, string> = { "360": "IDR", "458": "MYR", "702": "SGD", "764": "THB", "840": "USD" };

/** Null when the text is no payment code. */
export function readPayment(text: string): Payment | null {
  if (!text.startsWith("000201")) return null;
  const fields = readFields(text);
  if (!fields?.has("59")) return null;
  const accounts = Array.from(fields).filter(([name]) => Number(name) >= 26 && Number(name) <= 51).map(([, value]) => readFields(value) ?? new Map<string, string>());
  const national = accounts.find((account) => account.get("00")?.toUpperCase() === "ID.CO.QRIS.WWW");
  const at = text.lastIndexOf("6304");
  return {
    isQris: national !== undefined,
    isIntact: at === text.length - 8 && checksum(text.slice(0, at + 4)) === text.slice(at + 4).toUpperCase(),
    isDynamic: fields.get("01") === "12",
    merchant: fields.get("59")!.trim(),
    city: fields.get("60")?.trim() ?? "",
    amount: fields.get("54") ?? null,
    currency: CURRENCIES[fields.get("53") ?? ""] ?? `currency ${fields.get("53") ?? "unknown"}`,
    merchantId: national?.get("02") ?? null,
    provider: accounts.find((account) => account !== national)?.get("00") ?? null,
  };
}
