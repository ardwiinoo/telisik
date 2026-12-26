const NOT_MOBILE = "Enter an Indonesian mobile number, such as 0812-3456-7890 or +62 812 3456 7890.";
const FOREIGN = "This number is from another country. Telisik reads Indonesian mobile numbers only, which start with 08 or +62 8. You can look up a foreign one on aduannomor.id yourself.";

/** `number` is in the international form, such as +6281234567890. */
export type ParsedPhone = { number: string; error?: undefined } | { number?: undefined; error: string };

export function parseMobile(input: string): ParsedPhone {
  // Numbers copied from a contact can carry invisible marks for the direction of the text.
  const text = input.replace(/[\p{Cf}\s().\-\u2010-\u2015/]/gu, "");
  if (!/^\+?\d+$/.test(text)) return { error: NOT_MOBILE };
  if (/^(?:\+|00)(?!62)[1-9]/.test(text)) return { error: FOREIGN };
  // The 0 of the local form sometimes stays in: +62 (0)812.
  const local = text.replace(/^(?:\+62|0062|62)?0?/, "");
  return /^8[1-9]\d{7,10}$/.test(local) ? { number: `+62${local}` } : { error: NOT_MOBILE };
}

/** As in "+62 812-3456-7890". */
export const formatMobile = (number: string) => number.replace(/^\+62(\d{3})(\d{3}(?=\d{3}$)|\d{4})(\d+)$/, "+62 $1-$2-$3");
/** Without the 0 or country code, as the form of aduannomor.id wants it. */
export const bareForm = (number: string) => number.replace(/^\+62/, "");
export const localForm = (number: string) => number.replace(/^\+62/, "0");
