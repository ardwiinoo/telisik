const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", laquo: "«", raquo: "»", middot: "·", bull: "•", copy: "©", reg: "®", trade: "™" };

/** Turns codes such as &amp; back into characters. Works without a browser, so it knows only common names. */
export const decodeEntities = (text: string) =>
  text.replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z]{2,8}));/gi, (code, decimal?: string, hex?: string, name?: string) => {
    if (name) return NAMED[name] ?? code;
    const point = decimal ? Number(decimal) : parseInt(hex!, 16);
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : code;
  });

/** Attributes of one tag, such as `<meta name="a" content=b>`. Names are in lower case. */
export function readAttributes(tag: string): Map<string, string> {
  const attributes = new Map<string, string>();
  for (const [, name, double, single, bare] of tag.matchAll(/(?<![\w:.-])([a-z][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) {
    // Browsers keep the first of a repeated attribute.
    if (!attributes.has(name.toLowerCase())) attributes.set(name.toLowerCase(), decodeEntities(double ?? single ?? bare ?? ""));
  }
  return attributes;
}

const MAX_TAG = 5_000;
const SKIPPED = new Set(["script", "style", "noscript", "template"]);

/**
 * Finds tags with these names in a page, each with the text up to the next tag. Comments, scripts and
 * styles are skipped, because tags in them do not count. Goes through the page once, however damaged it is.
 */
export function findTags(html: string, names: readonly string[], max = 500): { name: string; tag: string; text: string }[] {
  const found: { name: string; tag: string; text: string }[] = [];
  const lower = html.toLowerCase();
  let at = 0;
  while (found.length < max && (at = html.indexOf("<", at)) >= 0) {
    if (html.startsWith("<!--", at)) {
      const end = html.indexOf("-->", at);
      if (end < 0) break;
      at = end + 3;
      continue;
    }
    const name = /^[a-z][a-z0-9]*/.exec(lower.slice(at + 1, at + 20))?.[0] ?? "";
    if (SKIPPED.has(name)) {
      const end = lower.indexOf(`</${name}`, at);
      if (end < 0) break;
      at = end + 2;
      continue;
    }
    if (!names.includes(name)) {
      at++;
      continue;
    }
    const end = tagEnd(html, at);
    const next = html.indexOf("<", end);
    found.push({ name, tag: html.slice(at, end), text: html.slice(end, Math.min(next < 0 ? html.length : next, end + MAX_TAG)) });
    at = end;
  }
  return found;
}

/** Just after the ">" that closes a tag. One inside quotes does not. */
function tagEnd(html: string, start: number): number {
  const limit = Math.min(html.length, start + MAX_TAG);
  let quote = "";
  for (let i = start; i < limit; i++) {
    const character = html[i];
    if (quote) quote = character === quote ? "" : quote;
    else if (character === ">") return i + 1;
    else if ((character === '"' || character === "'") && /[=\s]/.test(html[i - 1])) quote = character;
  }
  return limit;
}
