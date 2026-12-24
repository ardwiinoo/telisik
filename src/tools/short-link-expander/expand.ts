import { safeFetch, SafeFetchError } from "@/server/safe-fetch";
import type { ExpandResult } from "./types";

export async function expand(url: string, fetcher: typeof safeFetch = safeFetch): Promise<ExpandResult> {
  const checkedAt = new Date().toISOString();
  try {
    const { hops } = await fetcher(url);
    return { asked: url, checkedAt, steps: hops };
  } catch (error) {
    // When even the first address fails there is no chain to show, only the reason.
    if (!(error instanceof SafeFetchError) || error.hops.length === 0) throw error;
    const { hops, url: failedUrl, code, message } = error;
    return { asked: url, checkedAt, steps: hops, failure: { url: failedUrl, code, message } };
  }
}
