import { parseDomain } from "./domain";
import { parseIp } from "./ip";

/** Longer addresses are refused by some of the services we use. */
const MAX_LENGTH = 2_048;

/** Takes a web address, with or without a scheme, and returns it in full, or null when it is not one. */
export function parseWebUrl(input: string): string | null {
  const text = input.trim();
  if (!text || /\s/.test(text)) return null;
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text);
  if (hasScheme && !/^https?:/i.test(text)) return null;
  const full = hasScheme ? text : `https://${text}`;
  if (!URL.canParse(full)) return null;
  const { href, hostname } = new URL(full);
  // An address without a scheme must have a real domain, so that "hello" is not taken for a website.
  const known = parseDomain(hostname) || parseIp(hostname.replace(/^\[|\]$/g, ""));
  return href.length <= MAX_LENGTH && (known || hasScheme) ? href : null;
}

export const INVALID_URL = "Enter a web address, such as https://example.com.";
