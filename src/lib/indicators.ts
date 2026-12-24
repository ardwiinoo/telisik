import { parseIp } from "./ip";

// Links, addresses and emails inside free text. The patterns run over whole logs, so
// none of them may repeat something open-ended inside something else that repeats.

const LABEL = "[\\p{L}\\p{N}](?:[\\p{L}\\p{N}-]{0,61}[\\p{L}\\p{N}])?";
const HOST = `(?:${LABEL}\\.){1,10}(?:xn--[a-z0-9-]{2,59}|\\p{L}{2,24})`;

export const LINK = /(?<![\p{L}\p{N}])(?:https?|ftp):\/\/[^\s<>"'`]+/giu;
export const EMAIL = new RegExp(`(?<![\\w.%+-])[\\w.%+-]{1,64}@${HOST}(?![\\p{L}\\p{N}-])`, "giu");
/** A domain name with what follows it, when nobody wrote https:// in front. */
export const BARE_LINK = new RegExp(`(?<![\\p{L}\\p{N}_@.:/%+-])${HOST}(?![\\p{L}\\p{N}@-])(?::\\d{1,5})?(?:[/?#][^\\s<>"'\`]*)?`, "giu");
export const IPV4 = /(?<![\w.])\d{1,3}(?:\.\d{1,3}){3}(?!\w|\.\d)/g;
export const IPV6 = /(?<![\w:.])[0-9a-f]{0,4}:[0-9a-f:]{1,38}(?![\w])/gi;

/** Drops punctuation that belongs to the sentence around a link. */
export function trimLink(link: string): string {
  let end = link.length;
  while (end > 0) {
    const last = link[end - 1];
    const isClosing = last === ")" || last === "]";
    if (isClosing && link.slice(0, end).includes(last === ")" ? "(" : "[")) break;
    if (!isClosing && !".,;:!?*}…”’".includes(last)) break;
    end--;
  }
  return link.slice(0, end);
}

export const findLinks = (text: string) => Array.from(text.matchAll(LINK), ([link]) => trimLink(link));
export const findEmails = (text: string) => Array.from(text.matchAll(EMAIL), ([email]) => email.toLowerCase());

export function findIps(text: string): string[] {
  const candidates = [...text.matchAll(IPV4), ...text.matchAll(IPV6)].sort((a, b) => a.index - b.index);
  return candidates.flatMap(([match]) => {
    // "::" alone is a valid address, but in a text it is only punctuation.
    const ip = /[0-9a-f]/i.test(match) ? (parseIp(match) ?? parseIp(match.replace(/:$/, ""))) : null;
    return ip ?? [];
  });
}

/** Undoes the usual ways of making links unclickable: hxxps, [.], (dot), [at]. */
export function refang(text: string): string {
  return text
    .replace(/(?<![a-z])hxxp(s?)(?=:|\[)/gi, "http$1")
    .replace(/(?<![a-z])fxp(?=:|\[)/gi, "ftp")
    .replace(/\[:\/\/\]/g, "://")
    .replace(/\[:\]/g, ":")
    .replace(/(?<=\S)(?:\[\.\]|\(\.\)|\{\.\}|\[dot\]|\(dot\))(?=\S)/gi, ".")
    .replace(/(?<=\S)(?:\[@\]|\[at\]|\(at\))(?=\S)/gi, "@");
}
