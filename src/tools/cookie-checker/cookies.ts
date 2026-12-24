import { plural } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";
import { levelFrom, type Judgement } from "@/lib/verdict";
import { safeFetch } from "@/server/safe-fetch";

const DAY = 86_400;
/** Browsers shorten anything longer. */
const MAX_DAYS = 400;

const SESSION = "Session, remembers the visitor during a visit";
type Purpose = { what: string; tracks?: true };
const KNOWN: [pattern: RegExp, purpose: Purpose][] = [
  [/^_ga(_|$)/, { what: "Google Analytics, counts visitors", tracks: true }],
  [/^_g(id|at)/, { what: "Google Analytics, counts visitors", tracks: true }],
  [/^_gcl_/, { what: "Google Ads, measures clicks on ads", tracks: true }],
  [/^(IDE|NID|DSID|test_cookie|__gads|__gpi)$/, { what: "Google, used for ads and settings", tracks: true }],
  [/^_fb[pc]$/, { what: "Meta, recognises visitors for ads", tracks: true }],
  [/^_ttp$|^_tt_/, { what: "TikTok, recognises visitors for ads", tracks: true }],
  [/^(MUID|_uet(sid|vid))$/, { what: "Microsoft, recognises visitors for ads", tracks: true }],
  [/^_cl(ck|sk)$/, { what: "Microsoft Clarity, records how the site is used", tracks: true }],
  [/^_hj/, { what: "Hotjar, records how the site is used", tracks: true }],
  [/^(hubspotutk|__hstc|__hssc|__hssrc)$/, { what: "HubSpot, recognises visitors for marketing", tracks: true }],
  [/^_pk_(id|ses)/, { what: "Matomo, counts visitors", tracks: true }],
  [/^(__cf_bm|_cfuvid|cf_clearance|__cflb)$/, { what: "Cloudflare, tells people from bots" }],
  [/^(ak_bmsc|bm_sv|bm_sz|bm_mi|_abck)$/, { what: "Akamai, tells people from bots" }],
  [/^(incap_ses|visid_incap|nlbi_)/, { what: "Imperva, tells people from bots" }],
  [/^(AWSALB|AWSALBCORS|AWSALBTG|AWSELB)/, { what: "Amazon, keeps a visitor on the same server" }],
  [/^(PHPSESSID|JSESSIONID|ASP\.NET_SessionId|connect\.sid|laravel_session|ci_session)$/, { what: SESSION }],
  [/^(XSRF-TOKEN|csrftoken|csrf_token|_csrf)$/i, { what: "Protects forms against forged requests" }],
  [/^(wordpress_|wp-)/, { what: "WordPress, login and settings" }],
  [/^(CookieConsent|OptanonConsent|OptanonAlertBoxClosed|euconsent)/, { what: "Remembers the answer to the cookie question" }],
];

export type Cookie = { name: string; from: string; domain: string | null; path: string | null; seconds: number | null; secure: boolean; httpOnly: boolean; sameSite: string | null };

export function parseCookie(header: string, from: string, now = Date.now()): Cookie {
  const [pair, ...attributes] = header.split(";").map((part) => part.trim());
  const values = new Map(attributes.map((attribute) => {
    const [key, ...value] = attribute.split("=");
    return [key.trim().toLowerCase(), value.join("=").trim()] as const;
  }));
  const maxAge = values.get("max-age");
  const expires = Date.parse(values.get("expires") ?? "");
  // Max-Age wins over Expires.
  const seconds = maxAge !== undefined && /^-?\d+$/.test(maxAge) ? Number(maxAge) : Number.isNaN(expires) ? null : Math.round((expires - now) / 1_000);
  return {
    name: pair.includes("=") ? pair.slice(0, pair.indexOf("=")).trim() : "", from, seconds,
    domain: values.get("domain")?.replace(/^\./, "").toLowerCase() || null,
    path: values.get("path") || null,
    secure: values.has("secure"), httpOnly: values.has("httponly"), sameSite: values.get("samesite")?.toLowerCase() || null,
  };
}

/** Why browsers do not store a cookie, or null when they do. */
export function refusal({ name, from, domain, path, secure, sameSite }: Cookie): string | null {
  const { protocol, hostname } = new URL(from);
  if (sameSite === "none" && !secure) return "Browsers refuse it: SameSite=None needs Secure.";
  if (secure && protocol !== "https:") return "Browsers refuse it: a Secure cookie cannot come over http.";
  if (domain && hostname !== domain && !hostname.endsWith(`.${domain}`)) return `Browsers refuse it: ${hostname} may not set cookies for ${domain}.`;
  if (/^__secure-/i.test(name) && !secure) return "Browsers refuse it: the name starts with __Secure-, but Secure is missing.";
  if (/^__host-/i.test(name) && (!secure || domain || path !== "/")) return "Browsers refuse it: the name starts with __Host-, which needs Secure, Path=/ and no Domain.";
  return null;
}

export function lifetime(seconds: number | null): string {
  if (seconds === null) return "until the browser closes";
  if (seconds <= 0) return "deleted at once";
  if (seconds < 3_600) return plural(Math.max(1, Math.round(seconds / 60)), "minute");
  if (seconds < 2 * DAY) return plural(Math.round(seconds / 3_600), "hour");
  const days = Math.round(seconds / DAY);
  return days > MAX_DAYS ? `${MAX_DAYS} days, the most browsers allow` : plural(days, "day");
}

export async function checkCookies(asked: string, fetcher: typeof safeFetch = safeFetch): Promise<Report> {
  const all: Cookie[] = [];
  const { url, status } = await fetcher(asked, {
    // Cookies are often set on a step before the page.
    onAnswer: ({ url, headers }) => void all.push(...(headers["set-cookie"] ?? []).map((header) => parseCookie(header, url))),
  });
  const cookies = all.filter(({ seconds }) => seconds === null || seconds > 0);
  const items = cookies.map((cookie) => {
    const purpose = KNOWN.find(([pattern]) => pattern.test(cookie.name))?.[1];
    const { name, seconds, domain, from, httpOnly, secure, sameSite } = cookie;
    const readers = domain ? `Sent to ${domain} and all its subdomains.` : `Sent only to ${new URL(from).hostname}.`;
    const facts = [httpOnly ? "Scripts cannot read it." : "Scripts on the page can read it.", ...(secure ? [] : ["Also sent over http."]), ...(sameSite === "none" ? ["Sent along when other sites load this one."] : [])];
    return { refused: refusal(cookie), tracks: Boolean(purpose?.tracks), isOpen: !secure, isReadable: !httpOnly && purpose?.what === SESSION, item: { value: name || "(no name)", tag: lifetime(seconds), note: [purpose && `${purpose.what}.`, refusal(cookie), readers, ...facts].filter(Boolean).join(" ") } };
  });
  const count = (key: "tracks" | "refused" | "isOpen" | "isReadable") => items.filter((item) => item[key]).length;
  return makeReport(url, {
    notice: judge({ total: items.length, status, tracking: count("tracks"), refused: count("refused"), open: count("isOpen"), readable: count("isReadable") }),
    lists: [{ title: "Cookies", what: "cookie", items: items.map(({ item }) => item) }],
  });
}

type Counts = Record<"total" | "status" | "tracking" | "refused" | "open" | "readable", number>;
function judge({ total, status, tracking, refused, open, readable }: Counts): Judgement {
  const are = (count: number) => `${count} ${count === 1 ? "is" : "are"}`;
  const problems = [
    ...(tracking > 0 ? [`${are(tracking)} known to recognise visitors, and set before anyone could agree. Many countries ask for consent first`] : []),
    ...(readable > 0 ? [`${are(readable)} for a session, but scripts on the page can read it`] : []),
    ...(open > 0 ? [`${are(open)} without Secure, so also sent over http`] : []),
    ...(refused > 0 ? [`${are(refused)} refused by browsers, so whatever needs it does not work`] : []),
    ...(status >= 400 ? [`The site answered with an error (${status}), so a browser may get other cookies`] : []),
  ];
  const level = levelFrom({ caution: problems.length > 0 });
  const title = total === 0 ? "No cookies from the server" : `${plural(total, "cookie")} on the first visit`;
  if (level === "caution") return { level, title, reasons: problems, advice: "If it is your site, fix these points. As a visitor, you can refuse or delete cookies in your browser." };
  return {
    level, title,
    reasons: [total === 0 ? "The first visit sets none" : "None is known for tracking, and all are sent over HTTPS only"],
    advice: "Look in your browser too. This is no guarantee, because scripts on the page can still set cookies there.",
  };
}
