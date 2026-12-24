import { plural } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";
import { safeFetch } from "@/server/safe-fetch";

const MEANINGS: Record<string, string> = {
  "accept-ranges": "Whether downloads can be resumed.",
  "access-control-allow-origin": "Which other sites may read this answer from a script.",
  "access-control-allow-credentials": "Whether those sites may do so with the visitor's cookies.",
  "access-control-allow-headers": "Which headers scripts of other sites may send.",
  "access-control-allow-methods": "Which methods scripts of other sites may use.",
  "access-control-expose-headers": "Which headers scripts of other sites may read.",
  age: "Seconds this answer has been in a cache.",
  "alt-svc": "Other ways to reach the site, usually HTTP/3.",
  "cache-control": "How long browsers and caches may keep this answer.",
  "cf-cache-status": "Whether Cloudflare had the page in its cache.",
  "cf-ray": "Number of this request at Cloudflare.",
  connection: "Whether the connection stays open for more requests.",
  "content-encoding": "How the page was compressed.",
  "content-language": "Language of the page.",
  "content-length": "Size of the answer in bytes.",
  "content-security-policy": "Which scripts and other content the page may load.",
  "content-security-policy-report-only": "A policy that is tested, but not enforced.",
  "content-type": "Kind of content, and how its text is stored.",
  "cross-origin-embedder-policy": "Whether the page only loads content that agreed to it.",
  "cross-origin-opener-policy": "Whether other windows can reach this page.",
  "cross-origin-resource-policy": "Which sites may load this content.",
  date: "Time of the server.",
  etag: "Fingerprint of this version, to skip downloads of what has not changed.",
  expires: "Older way to say how long the answer may be kept.",
  "keep-alive": "How long the connection stays open.",
  "last-modified": "When the page was last changed.",
  link: "Files or pages that belong to this one.",
  location: "Where the visitor is sent.",
  nel: "Asks browsers to report network errors.",
  "origin-agent-cluster": "Asks browsers to keep this site apart from its subdomains.",
  p3p: "Privacy policy for old versions of Internet Explorer. No longer used.",
  "permissions-policy": "Which features, such as the camera, the page may use.",
  pragma: "Older form of Cache-Control.",
  "referrer-policy": "How much of the address other sites see when a visitor follows a link.",
  "report-to": "Where browsers send reports.",
  "reporting-endpoints": "Where browsers send reports.",
  server: "Software the site says it runs.",
  "server-timing": "How long parts of the work took on the server.",
  "set-cookie": "Stores a cookie in the browser.",
  "strict-transport-security": "Makes browsers always use HTTPS.",
  "timing-allow-origin": "Which sites may measure how long loading takes.",
  "transfer-encoding": "How the answer was split for sending.",
  vary: "What a cache has to look at before it reuses the answer.",
  via: "Proxies the answer passed through.",
  "x-cache": "Whether a cache had the page.",
  "x-content-type-options": "Stops browsers from guessing file types.",
  "x-dns-prefetch-control": "Whether browsers look up linked domains in advance.",
  "x-frame-options": "Whether other sites may embed this page.",
  "x-permitted-cross-domain-policies": "Rules for Flash and PDF files from other sites.",
  "x-powered-by": "Software the site says it is built with.",
  "x-robots-tag": "Rules for search engines, such as noindex.",
  "x-ua-compatible": "Setting for old versions of Internet Explorer. No longer used.",
  "x-xss-protection": "Filter of old browsers. No longer used.",
};

/** Headers are read in lower case. This is how people write them. */
export const headerName = (name: string) =>
  name.split("-").map((part) => ({ etag: "ETag", www: "WWW", xss: "XSS", ua: "UA", dns: "DNS", cf: "CF", p3p: "P3P", nel: "NEL" })[part] ?? part[0]?.toUpperCase() + part.slice(1)).join("-");

export async function listHeaders(asked: string, fetcher: typeof safeFetch = safeFetch): Promise<Report> {
  const { url, status, headers } = await fetcher(asked);
  const items = Object.entries(headers).flatMap(([name, value]) =>
    (Array.isArray(value) ? value : [value ?? ""]).map((text) => ({ value: `${headerName(name)}: ${text}`, note: MEANINGS[name] })),
  );
  const { server, "x-powered-by": poweredBy } = headers;
  const versioned = [server, poweredBy].flat().filter((value) => value && /\d+\.\d+/.test(value));
  return makeReport(url, {
    notice: {
      tone: status >= 400 ? "neutral" : "accent",
      title: `Status ${status}, ${plural(items.length, "header")}`,
      text: status >= 400 ? "The site answered with an error. It may block automatic visits, so a browser could get different headers." : url !== asked ? "These are the headers of the page after redirects." : undefined,
    },
    lists: [{ title: "Headers", what: "header", items }],
    remarks: versioned.map((value) => `The site tells everyone which version it runs (${value}). That helps attackers more than visitors, so it is better hidden.`),
    links: [{ label: "Rate the security headers", href: `/tools/security-headers#q=${encodeURIComponent(url)}` }],
  });
}
