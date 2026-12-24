import { getDomain } from "tldts";
import { z } from "zod";
import { plural } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";
import { safeFetch, SafeFetchError } from "@/server/safe-fetch";
import { askService } from "@/server/service";

const DAY = 86_400;
const YEAR = 365 * DAY;
const HALF_YEAR = 180 * DAY;

/** `unknown` holds the parts that browsers ignore, such as a typing mistake. */
export type Hsts = { seconds: number; subdomains: boolean; preload: boolean; unknown: string[] };
export function parseHsts(header: string | undefined): Hsts | null {
  const parts = (header ?? "").split(";").map((part) => part.trim().toLowerCase());
  const age = parts.map((part) => /^max-age\s*=\s*"?(\d+)"?$/.exec(part)?.[1]).find(Boolean);
  return age === undefined ? null : { seconds: Number(age), subdomains: parts.includes("includesubdomains"), preload: parts.includes("preload"), unknown: parts.filter((part) => part && !/^max-age\b|^includesubdomains$|^preload$/.test(part)) };
}

const schema = z.object({ status: z.string(), preloadedDomain: z.string().optional() });
/** Whether browsers know the domain in advance. Null when the service does not answer. */
async function askPreload(domain: string, fetcher: typeof fetch) {
  try {
    const { body } = await askService(`https://hstspreload.org/api/v2/status?domain=${encodeURIComponent(domain)}`, { service: "hstspreload.org", timeoutMs: 8_000 }, fetcher);
    return schema.parse(body);
  } catch {
    return null;
  }
}

export async function checkHsts(domain: string, fetcher: typeof safeFetch = safeFetch, api: typeof fetch = fetch): Promise<Report> {
  const [secure, plain, preload] = await Promise.all([
    fetcher(`https://${domain}/`, { followRedirects: false }),
    fetcher(`http://${domain}/`, { followRedirects: false, timeoutMs: 6_000 }).catch((error) => {
      if (error instanceof SafeFetchError) return null;
      throw error;
    }),
    askPreload(domain, api),
  ]);
  const raw = secure.headers["strict-transport-security"];
  const hsts = parseHsts(raw);
  const isPreloaded = preload?.status === "preloaded";
  const target = plain?.headers.location;
  // Preloading asks for a redirect to HTTPS on the same host first.
  const redirects = plain === null || (plain.status >= 300 && plain.status < 400 && Boolean(target) && URL.canParse(target!, `http://${domain}/`) && new URL(target!, `http://${domain}/`).href.startsWith(`https://${domain}/`));

  const isRoot = getDomain(domain, { allowPrivateDomains: true }) === domain;
  const conditions: [met: boolean, value: string, note: string][] = [
    [isRoot, "Is a domain of its own", "Only whole domains can be added, not subdomains such as www."],
    [redirects, "http leads to https on the same name", plain === null ? "Nothing answers over http, which is fine too." : "The first redirect must go to https before it goes anywhere else."],
    [(hsts?.seconds ?? 0) >= YEAR, "Lasts at least a year", "max-age=31536000 or more."],
    [hsts?.subdomains ?? false, "Covers subdomains", "includeSubDomains. Make sure that every subdomain works over https first."],
    [hsts?.preload ?? false, "Asks to be preloaded", "preload. Hard to undo, so add it only when you are sure."],
  ];
  const remarks: string[] = [];
  if (hsts && hsts.unknown.length > 0) remarks.push(`Browsers ignore the part "${hsts.unknown[0].slice(0, 80)}". Check it for a typing mistake.`);
  if (hsts && hsts.seconds > 0 && hsts.seconds < HALF_YEAR) remarks.push("Use at least 180 days, better a year, so that people who visit rarely are protected too.");
  if (hsts && hsts.seconds > 0 && !hsts.subdomains) remarks.push("Subdomains are not covered. Cookies of this domain can then still leak through a subdomain over http.");
  if (plain?.headers["strict-transport-security"]) remarks.push("The header is also sent over http, where browsers ignore it.");
  if (!redirects) remarks.push("http does not lead to https on the same name first, so a first visit stays unprotected.");
  if (Array.isArray(raw) || (raw?.includes(",") ?? false)) remarks.push("The header is sent more than once. Browsers use only the first.");

  return makeReport(domain, {
    notice: judge(hsts, raw, isPreloaded),
    rows: [
      ...(raw ? [{ label: "Header", value: raw }] : []),
      ...(hsts ? [{ label: "Lasts", value: hsts.seconds < DAY ? plural(hsts.seconds, "second") : plural(Math.floor(hsts.seconds / DAY), "day") }] : []),
      {
        label: "Preload list",
        value: !preload ? "could not be checked" : isPreloaded ? `yes${preload.preloadedDomain && preload.preloadedDomain !== domain ? `, through ${preload.preloadedDomain}` : ""}` : preload.status === "pending" ? "waiting to be added" : "no",
      },
    ],
    remarks,
    lists: isPreloaded ? [] : [{ title: "Conditions for the preload list", what: "condition", items: conditions.map(([met, value, note]) => ({ value, tag: met ? "met" : "not met", note })), about: "Browsers know the domains on this list before the first visit. It is not needed for most sites." }],
    links: [{ label: "The preload list", href: "https://hstspreload.org/" }],
  });
}

function judge(hsts: Hsts | null, raw: string | undefined, isPreloaded: boolean): Report["notice"] {
  if (isPreloaded) return { tone: "accent", title: "Browsers always use HTTPS, even on the first visit", text: "The domain is on the list that is built into browsers." };
  if (!hsts)
    return raw
      ? { tone: "danger", title: "The header is not valid", text: "It has no max-age, so browsers ignore it." }
      : { tone: "danger", title: "HSTS is off", text: "Someone on the same network can keep a visitor on http, where the page can be read and changed. Send Strict-Transport-Security: max-age=31536000." };
  if (hsts.seconds === 0) return { tone: "danger", title: "HSTS is being turned off", text: "max-age=0 tells browsers to forget the rule." };
  return { tone: "accent", title: "HSTS is on", text: "After the first visit, browsers only use HTTPS for this domain." };
}
