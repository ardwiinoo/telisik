import { parseIp } from "@/lib/ip";
import { hasPublicEnding } from "@/lib/public-ending";
import { BARE_LINK, EMAIL, IPV4, IPV6, LINK, refang, trimLink } from "@/lib/indicators";
import { InputError, type TextResult } from "@/lib/text-tool";

const dots = (text: string) => text.replaceAll(".", "[.]");

function defangLink(link: string): string {
  const trimmed = trimLink(link);
  const [, scheme, host, rest] = /^([a-z]+):\/\/([^/?#]*)(.*)$/i.exec(trimmed)!;
  const safeScheme = scheme.replace(/^http/i, "hxxp").replace(/^ftp/i, "fxp");
  return `${safeScheme}://${dots(host)}${rest}${link.slice(trimmed.length)}`;
}

const isIp = (text: string) => parseIp(text) !== null && /[0-9a-f]/i.test(text);

/** Kinds in order of precedence: a domain inside a link is part of the link. */
const KINDS: [RegExp, (match: string) => string][] = [
  [LINK, defangLink],
  [EMAIL, (match) => dots(match).replace("@", "[@]")],
  [IPV4, (match) => (isIp(match) ? dots(match) : match)],
  [IPV6, (match) => (isIp(match) ? match.replaceAll(":", "[:]") : match)],
  [BARE_LINK, (match) => match.replace(/^[^/?#:]+/, (host) => (hasPublicEnding(host) ? dots(host) : host))],
];

/** Applies the first kind to the text and the other kinds to what lies between its matches. */
function apply(text: string, [kind, ...others]: typeof KINDS): string {
  if (!kind) return text;
  const [pattern, change] = kind;
  let result = "";
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    result += apply(text.slice(end, match.index), others) + change(match[0]);
    end = match.index + match[0].length;
  }
  return result + apply(text.slice(end), others);
}

export function defang(text: string): TextResult {
  const value = apply(text, KINDS);
  if (value === text) throw new InputError("No link, domain, IP address or email address was found in this text.");
  return { values: [{ label: "Defanged", value }] };
}

export const restore = (text: string): TextResult => ({
  notice: { title: "These links work again", text: "Do not open them unless you know they are safe." },
  values: [{ label: "Restored", value: refang(text) }],
});
