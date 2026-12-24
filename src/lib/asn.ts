import { parseIp } from "./ip";

const MAX_ASN = 4_294_967_295;

/** Takes an IP address, or the number of a network such as AS15169 or 15169. */
export function parseNetwork(input: string): string | null {
  const number = /^(?:asn?)?\s*(\d{1,10})$/i.exec(input.trim())?.[1];
  if (number === undefined) return parseIp(input);
  return Number(number) > 0 && Number(number) <= MAX_ASN ? `AS${Number(number)}` : null;
}

export const INVALID_NETWORK = "Enter an IP address such as 8.8.8.8, or a network number such as AS15169.";
