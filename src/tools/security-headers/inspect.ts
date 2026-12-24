import { safeFetch } from "@/server/safe-fetch";
import { checkCookies, rateHeaders } from "./rate";
import type { HeadersResult } from "./types";

export async function inspectHeaders(asked: string, fetcher: typeof safeFetch = safeFetch): Promise<HeadersResult> {
  const plain = new URL(asked);
  plain.protocol = "http:";
  plain.port = "";
  const [page, plainUrl] = await Promise.all([
    fetcher(asked),
    // A site that does not answer over http at all is fine, so a failure is not an error.
    fetcher(plain.href, { timeoutMs: 6_000 }).then((response) => response.url, () => null),
  ]);
  return {
    asked,
    url: page.url,
    status: page.status,
    checkedAt: new Date().toISOString(),
    checks: rateHeaders(page.headers, page.url, plainUrl),
    cookies: { total: page.headers["set-cookie"]?.length ?? 0, problems: checkCookies(page.headers["set-cookie"]) },
  };
}
