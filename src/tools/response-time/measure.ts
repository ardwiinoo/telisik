import { plural } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";
import { safeFetch, SafeFetchError, type Timings } from "@/server/safe-fetch";

const VISITS = 3;
const TIMEOUT_MS = 15_000;
const MAX_BYTES = 5_000_000;
/** Limits of Google for the time to the first byte. */
const GOOD_MS = 800;
const SLOW_MS = 1_800;

const PARTS: { key: keyof Timings; label: string; advice: string }[] = [
  { key: "dns", label: "Finding the address (DNS)", advice: "Finding the address takes longest. A faster DNS provider, or a longer TTL, helps." },
  { key: "connect", label: "Connecting", advice: "Connecting takes longest, which is mostly distance. A CDN brings the site closer to visitors." },
  { key: "tls", label: "Encryption (TLS)", advice: "Setting up encryption takes longest. TLS 1.3 and a CDN shorten it." },
  { key: "wait", label: "Waiting for the server", advice: "The server takes longest to think. Caching pages, or a faster database, helps." },
];

export const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const show = (ms: number) => `${Math.round(ms).toLocaleString("en-US")} ms`;

export async function measureSite(asked: string, fetcher: typeof safeFetch = safeFetch): Promise<Report> {
  const first = await fetcher(asked, { maxBytes: MAX_BYTES, timeoutMs: TIMEOUT_MS });
  const visits = [first];
  // One after another, so that the visits do not slow each other down.
  let failures = 0;
  for (let visit = 1; visit < VISITS; visit++) {
    try {
      visits.push(await fetcher(first.url, { maxBytes: MAX_BYTES, timeoutMs: TIMEOUT_MS, followRedirects: false }));
    } catch (error) {
      if (!(error instanceof SafeFetchError)) throw error;
      failures++;
    }
  }

  const firstByte = ({ dns, connect, tls, wait }: Timings) => (dns ?? 0) + connect + (tls ?? 0) + wait;
  const typical = median(visits.map(({ timings }) => firstByte(timings)));
  const parts = PARTS.map((part) => ({ ...part, ms: median(visits.map(({ timings }) => timings[part.key] ?? 0)) }));
  const longest = parts.reduce((a, b) => (b.ms > a.ms ? b : a));
  const speed = typical <= GOOD_MS ? "Fast" : typical <= SLOW_MS ? "Could be faster" : "Slow";

  const remarks: string[] = [];
  if (typical > GOOD_MS) remarks.push(longest.advice);
  if (failures > 0) remarks.push(`${plural(failures, "visit")} of ${VISITS} got no answer, so the site is not always reachable.`);
  if (first.hops.length > 1) remarks.push(`The address redirects ${first.hops.length === 2 ? "once" : `${first.hops.length - 1} times`} before the page. Each redirect adds a wait that is not counted here.`);
  if (first.status >= 400) remarks.push(`The site answered with an error (${first.status}), which can be faster or slower than the real page.`);
  return makeReport(first.url, {
    notice: { tone: typical > SLOW_MS ? "danger" : "accent", title: `${speed}: ${show(typical)} to the first byte`, text: `Up to 800 ms is good, over 1,800 ms is slow. This is the median of ${plural(visits.length, "first visit")}.` },
    rows: [
      ...parts.filter(({ key }) => key !== "tls" || first.timings.tls !== null).map(({ label, ms }) => ({ label, value: show(ms) })),
      { label: "Downloading the page", value: `${show(median(visits.map(({ timings }) => timings.download)))}${first.truncated ? ", only the first 5 MB" : ""}` },
    ],
    remarks,
    lists: [{ title: "Each visit", what: "time", items: visits.map(({ timings }, index) => ({ value: show(firstByte(timings)), tag: `visit ${index + 1}` })) }],
  });
}
