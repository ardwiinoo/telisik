import { parseDomain } from "./domain";
import { parseIp } from "./ip";

export type InputKind = "domain" | "ip" | "url" | "username";
/** `domain` is set for a URL whose host is a domain, so domain tools can use it too. */
export type Detection = { kind: InputKind; value: string; domain?: string };

const USERNAME = /^[a-z0-9_](?:[a-z0-9_.-]{0,28}[a-z0-9_-])?$/i;

/** Recognises what the user pasted. Runs entirely in the browser. */
export function detectInput(input: string): Detection | null {
  const text = input.trim();
  if (!text) return null;

  const ip = parseIp(text);
  if (ip) return { kind: "ip", value: ip };

  if (text.startsWith("@")) {
    const name = text.slice(1);
    return USERNAME.test(name) ? { kind: "username", value: name } : null;
  }

  const domain = parseDomain(text) ?? undefined;
  if (/^https?:\/\//i.test(text)) {
    return URL.canParse(text) ? { kind: "url", value: text, domain } : null;
  }
  if (domain) {
    return /[/?#]/.test(text)
      ? { kind: "url", value: `http://${text}`, domain }
      : { kind: "domain", value: domain };
  }
  // A dotted string made only of digits is a mistyped IP address, not a username.
  if (USERNAME.test(text) && !/^[\d.]*\.[\d.]*$/.test(text)) return { kind: "username", value: text };
  return null;
}
