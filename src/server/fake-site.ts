import type { IncomingHttpHeaders } from "node:http";
import { SafeFetchError, type Hop, type safeFetch, type Timings } from "./safe-fetch";

type Answer = { status?: number; headers?: IncomingHttpHeaders; body?: string | Buffer; timings?: Partial<Timings> };
type Asked = { url: string; headers: Record<string, string> };

/**
 * For tests: a web that knows only these addresses. A text stands for a failure with that code.
 * Several answers for one address are given in turn, the last one again and again.
 */
export function fakeSite(pages: Record<string, Answer | string | (Answer | string)[] | ((asked: Asked) => Answer)>) {
  const asked: string[] = [];
  const turns = new Map<string, number>();
  const fetcher: typeof safeFetch = async (input, { maxBytes = 0, followRedirects = true, onAnswer, headers: sent = {} } = {}) => {
    const hops: Hop[] = [];
    let url = new URL(input).href;
    for (;;) {
      asked.push(url);
      const page = pages[url] ?? "host_not_found";
      const turn = turns.get(url) ?? 0;
      turns.set(url, turn + 1);
      const answer = Array.isArray(page) ? page[Math.min(turn, page.length - 1)] : typeof page === "function" ? page({ url, headers: sent }) : page;
      if (typeof answer === "string") throw new SafeFetchError(502, answer, `Failed: ${answer}`, hops, url);
      const { status = 200, headers = {}, body = "", timings } = answer;
      hops.push({ url, status });
      onAnswer?.({ url, status, headers });
      if (followRedirects && status >= 300 && status < 400 && headers.location) {
        if (hops.length > 10) throw new SafeFetchError(502, "too_many_redirects", "Too many", hops, url);
        url = new URL(headers.location, url).href;
        continue;
      }
      const bytes = Buffer.from(body);
      return {
        url, status, headers, hops, body: bytes.subarray(0, maxBytes), truncated: maxBytes > 0 && bytes.length > maxBytes,
        timings: { dns: 10, connect: 10, tls: 10, wait: 10, download: 10, ...timings },
      };
    }
  };
  return Object.assign(fetcher, { asked });
}
