import { gunzipSync } from "node:zlib";
import { formatDate, plural } from "@/lib/format";
import { decodeEntities } from "@/lib/html";
import { makeReport, type Report } from "@/lib/report";
import { safeFetch, SafeFetchError } from "@/server/safe-fetch";
import { parseRobots } from "@/tools/robots-txt-checker/robots";

/** The standard allows 50 MB. This is enough for 50,000 usual addresses. */
const MAX_BYTES = 10_000_000;
const MAX_PAGES = 50_000;
const MAX_PARTS = 10;
const MAX_SHOWN = 100;
const TIMEOUT_MS = 10_000;

export type Sitemap = { kind: "pages" | "index"; entries: { url: string; changed: string | null }[] };

/** Null when the text is no sitemap. */
export function parseSitemap(text: string): Sitemap | null {
  const root = /<(?:\w+:)?(urlset|sitemapindex)[\s>]/i.exec(text.slice(0, 5_000))?.[1].toLowerCase();
  if (!root) {
    // A plain list of addresses is allowed too.
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    return lines.length > 0 && lines.every((line) => /^https?:\/\/\S+$/.test(line)) ? { kind: "pages", entries: lines.map((url) => ({ url, changed: null })) } : null;
  }
  const kind = root === "urlset" ? "pages" : "index";
  const entries: Sitemap["entries"] = [];
  // Cut at the start of each entry, because a pattern over a whole entry is slow when its end is missing.
  for (const part of text.split(kind === "pages" ? /<(?:\w+:)?url>/i : /<(?:\w+:)?sitemap>/i).slice(1)) {
    const url = tag(part, "loc");
    if (url) entries.push({ url, changed: tag(part, "lastmod") });
  }
  return { kind, entries };
}

function tag(part: string, name: string): string | null {
  const start = new RegExp(`<${name}>\\s*(?:<!\\[CDATA\\[)?`, "i").exec(part);
  if (!start) return null;
  const from = start.index + start[0].length;
  const end = part.indexOf("<", from);
  const value = (end < 0 ? part.slice(from) : part.slice(from, end)).replace(/\]\]>\s*$/, "").trim();
  return decodeEntities(value) || null;
}

type Loaded = { url: string; status: number; sitemap: Sitemap | null; truncated: boolean };
async function load(address: string, fetcher: typeof safeFetch): Promise<Loaded> {
  const { url, status, body, truncated } = await fetcher(address, { maxBytes: MAX_BYTES, timeoutMs: TIMEOUT_MS });
  if (status >= 400) return { url, status, sitemap: null, truncated };
  return { url, status, truncated, sitemap: parseSitemap(unpack(body)) };
}

/** Files that end in .gz are compressed themselves, whatever the server says about the transfer. */
function unpack(body: Buffer): string {
  if (body[0] !== 0x1f || body[1] !== 0x8b) return body.toString("utf8");
  try {
    return gunzipSync(body, { maxOutputLength: MAX_BYTES }).toString("utf8");
  } catch {
    return "";
  }
}

const isSitemapAddress = ({ pathname }: URL) => /\.(xml|gz|txt)$/i.test(pathname) || /sitemap/i.test(pathname);

async function findAddresses(asked: URL, fetcher: typeof safeFetch): Promise<{ named: boolean; addresses: string[] }> {
  if (isSitemapAddress(asked)) return { named: true, addresses: [asked.href] };
  const usual = [`${asked.origin}/sitemap.xml`, `${asked.origin}/sitemap_index.xml`];
  try {
    const { status, body } = await fetcher(`${asked.origin}/robots.txt`, { maxBytes: 512_000, timeoutMs: TIMEOUT_MS });
    const named = status < 400 ? parseRobots(body.toString("utf8")).sitemaps.filter((address) => URL.canParse(address)) : [];
    return named.length > 0 ? { named: true, addresses: named } : { named: false, addresses: usual };
  } catch (error) {
    // Without an answer from the site there is nothing else to try.
    if (error instanceof SafeFetchError && error.code !== "site_timeout") throw error;
    return { named: false, addresses: usual };
  }
}

export async function checkSitemap(askedUrl: string, fetcher: typeof safeFetch = safeFetch): Promise<Report> {
  const asked = new URL(askedUrl);
  const { named, addresses } = await findAddresses(asked, fetcher);
  let main: Loaded | null = null;
  for (const address of addresses.slice(0, 3)) {
    main = await load(address, fetcher);
    if (main.sitemap) break;
  }
  if (!main?.sitemap)
    return makeReport(askedUrl, {
      notice: named
        ? { tone: "danger", title: "This is not a sitemap", text: `${main!.url} ${main!.status >= 400 ? `answers with ${main!.status}` : "holds something else, such as a web page"}. Search engines ignore it.` }
        : { tone: "neutral", title: "No sitemap found", text: "None is named in robots.txt or at the usual address. A small site whose pages link to each other does not need one." },
    });

  const { url, truncated, sitemap } = main;
  const parts = sitemap.kind === "index" ? sitemap.entries : [];
  const read = await Promise.all(parts.slice(0, MAX_PARTS).map(({ url: part }) => load(part, fetcher).catch(() => null)));
  const pages = sitemap.kind === "pages" ? sitemap.entries : read.flatMap((part) => part?.sitemap?.entries ?? []);
  const failed = parts.slice(0, MAX_PARTS).filter((_, index) => !read[index]?.sitemap);
  const isPartial = truncated || parts.length > MAX_PARTS || failed.length > 0 || read.some((part) => part?.truncated);

  const remarks: string[] = [];
  if (failed.length > 0) remarks.push(`${plural(failed.length, "part")} of the index could not be read, such as ${failed[0].url}.`);
  if (parts.length > MAX_PARTS) remarks.push(`The index has ${parts.length.toLocaleString("en-US")} parts. Only the first ${MAX_PARTS} were counted.`);
  if (truncated || read.some((part) => part?.truncated)) remarks.push("Telisik reads 10 MB of a sitemap. At least one is larger, so not all its pages were counted.");
  if (sitemap.kind === "pages" && pages.length > MAX_PAGES) remarks.push("A sitemap may hold 50,000 addresses. Split it and list the parts in an index.");
  const host = new URL(url).hostname;
  const count = (test: (address: URL) => boolean) => pages.filter((page) => URL.canParse(page.url) && test(new URL(page.url))).length;
  const invalid = pages.filter((page) => !URL.canParse(page.url)).length;
  if (invalid > 0) remarks.push(`${plural(invalid, "address is", "addresses are")} not complete. Each has to start with https://.`);
  const elsewhere = count((address) => address.hostname !== host);
  if (elsewhere > 0) remarks.push(`${plural(elsewhere, "address leads", "addresses lead")} to another host than ${host}. Search engines ignore those unless robots.txt of that host names this sitemap.`);
  const plain = url.startsWith("https:") ? count((address) => address.protocol === "http:") : 0;
  if (plain > 0) remarks.push(`${plural(plain, "address still uses", "addresses still use")} http instead of https.`);
  if (!named) remarks.push("The sitemap is not named in robots.txt. Add a Sitemap line, so that every search engine finds it.");
  const dates = pages.flatMap(({ changed }) => (changed && !Number.isNaN(Date.parse(changed)) ? [Date.parse(changed)] : []));
  const newest = dates.length > 0 ? new Date(dates.reduce((a, b) => Math.max(a, b))).toISOString() : null;
  if (pages.length > 0 && dates.length === 0) remarks.push("No page has a date. With lastmod, search engines see sooner what changed.");
  if (newest && Date.parse(newest) > Date.now() + 86_400_000) remarks.push("Some dates are in the future, so search engines may not trust them.");

  return makeReport(askedUrl, {
    notice: pages.length === 0
      ? { tone: "danger", title: "The sitemap is empty", text: "It holds no addresses that could be read." }
      : { tone: "accent", title: `${isPartial ? "At least " : ""}${plural(pages.length, "page")}${parts.length > 0 ? ` in ${plural(parts.length, "sitemap")}` : ""}` },
    rows: [
      { label: "Sitemap", value: url },
      ...(newest ? [{ label: "Last change", value: formatDate(newest) }] : []),
    ],
    remarks,
    lists: [
      { title: "Parts of the index", what: "sitemap", items: parts.slice(0, MAX_SHOWN).map(toItem) },
      { title: "Pages", what: "page", items: pages.slice(0, MAX_SHOWN).map(toItem), about: pages.length > MAX_SHOWN ? `The first ${MAX_SHOWN} are shown.` : undefined },
    ],
  });
}

const toItem = ({ url, changed }: Sitemap["entries"][number]) => ({ value: url, tag: changed ? formatDate(changed) : undefined });
