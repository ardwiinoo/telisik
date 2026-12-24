import { LINK, trimLink } from "@/lib/indicators";
import { InputError, type TextResult } from "@/lib/text-tool";
import { parseWebUrl } from "@/lib/web-url";

/** Parameters that only serve to follow people, on any site. */
const TRACKERS = new Set(
  ("fbclid gclid gclsrc dclid gbraid wbraid gad_source gad_campaignid msclkid yclid ysclid twclid ttclid li_fat_id epik sccid rdt_cid igsh igshid mibextid " +
    "mc_cid mc_eid mkt_tok _hsenc _hsmi __hstc __hssc __hsfp hsctatracking vero_id oly_anon_id oly_enc_id _openstat wickedid srsltid s_kwcid " +
    "rb_clickid ml_subscriber ml_subscriber_hash _branch_match_id _branch_referrer").split(" "),
);
const TRACKER_FAMILIES = /^(?:utm_|mtm_|pk_|hsa_)/;

/** Short names that mean tracking only on these sites. Elsewhere they can be needed. */
const SITE_TRACKERS: [site: string, names: string][] = [
  ["youtube.com", "si feature pp"],
  ["youtu.be", "si feature"],
  ["spotify.com", "si"],
  ["x.com", "s t"],
  ["twitter.com", "s t"],
  ["tiktok.com", "_r _t is_from_webapp is_copy_url sender_device sender_web_id"],
  ["facebook.com", "__tn__ __cft__[0] rdid share_url"],
  ["shopee.co.id", "sp_atk xptdk uls_trackid"],
  ["tokopedia.com", "extparam"],
  ["amazon.com", "ref ref_ qid sr crid sprefix dib dib_tag"],
];

/** Pages of large sites that only pass visitors on, and the parameter with the real address. */
const REDIRECTS: { host: RegExp; path: RegExp; names: string[] }[] = [
  { host: /^(?:www\.)?google\.(?:com|co\.[a-z]{2}|[a-z]{2})$/, path: /^\/url$/, names: ["q", "url"] },
  { host: /^(?:l|lm)\.facebook\.com$/, path: /^\/l\.php$/, names: ["u"] },
  { host: /^l\.instagram\.com$/, path: /^\/$/, names: ["u"] },
  { host: /^(?:www\.)?youtube\.com$/, path: /^\/redirect$/, names: ["q"] },
  { host: /^out\.reddit\.com$/, path: /./, names: ["url"] },
  { host: /^duckduckgo\.com$/, path: /^\/l\/$/, names: ["uddg"] },
  { host: /\.safelinks\.protection\.outlook\.com$/, path: /./, names: ["url"] },
];

const isOn = (host: string, site: string) => host === site || host.endsWith(`.${site}`);

function decode(text: string): string {
  try {
    return decodeURIComponent(text.replaceAll("+", " "));
  } catch {
    return text;
  }
}

function realAddress(link: string): string | null {
  if (!URL.canParse(link)) return null;
  const { hostname, pathname, searchParams } = new URL(link);
  const redirect = REDIRECTS.find(({ host, path }) => host.test(hostname) && path.test(pathname));
  const target = redirect?.names.map((name) => searchParams.get(name)).find((value) => value && /^https?:\/\//i.test(value) && URL.canParse(value));
  return target ?? null;
}

/** Works on the text of the link, because parsing and rebuilding it could change the rest. */
export function cleanLink(original: string): { link: string; removed: string[] } {
  let link = original;
  const removed: string[] = [];
  for (let step = 0; step < 5; step++) {
    const target = realAddress(link);
    if (!target) break;
    removed.push(`redirect through ${new URL(link).hostname}`);
    link = target;
  }

  const host = URL.canParse(link) ? new URL(link).hostname : "";
  const siteNames = SITE_TRACKERS.filter(([site]) => isOn(host, site)).flatMap(([, names]) => names.split(" "));
  const isTracker = (part: string) => {
    const name = decode(part.split("=", 1)[0]).toLowerCase();
    return TRACKERS.has(name) || TRACKER_FAMILIES.test(name) || siteNames.includes(name);
  };

  const hashAt = link.indexOf("#");
  const beforeHash = hashAt < 0 ? link : link.slice(0, hashAt);
  const hash = hashAt < 0 ? "" : link.slice(hashAt);
  const queryAt = beforeHash.indexOf("?");
  if (queryAt < 0) return { link, removed };
  const parts = beforeHash.slice(queryAt + 1).split("&");
  const kept = parts.filter((part) => !isTracker(part));
  if (kept.length === parts.length) return { link, removed };
  removed.push(...parts.filter(isTracker));
  return { link: `${beforeHash.slice(0, queryAt)}${kept.length > 0 ? `?${kept.join("&")}` : ""}${hash}`, removed };
}

export function cleanText(text: string): TextResult {
  const items: { value: string; note: string }[] = [];
  function clean(link: string) {
    const result = cleanLink(link);
    const { hostname } = new URL(result.link);
    items.push(...result.removed.map((value) => ({ value, note: `from the link to ${hostname}` })));
    return result.link;
  }

  let links = 0;
  let value = text.replace(LINK, (match) => {
    const link = trimLink(match);
    if (!URL.canParse(link)) return match;
    links++;
    return clean(link) + match.slice(link.length);
  });
  if (links === 0) {
    // One link without https:// in front of it, as browsers show them.
    if (!parseWebUrl(text)) throw new InputError("No link was found. Paste a link, or a text with links that start with https://.");
    value = clean(`https://${text.trim()}`).replace(/^https:\/\//, "");
  }
  return {
    notice: items.length === 0 ? { tone: "neutral", title: "No known trackers found", text: "The link stays as it was. It may still use a tracker that is not on our list." } : undefined,
    values: [{ label: links > 1 || value.trim() !== value || /\s/.test(value) ? "Clean text" : "Clean link", value }],
    lists: items.length > 0 ? [{ title: "Removed", what: "removed part", items }] : undefined,
  };
}
