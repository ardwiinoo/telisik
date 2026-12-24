import { z } from "zod";
import { askService } from "@/server/service";
import type { ArchiveResult, Snapshot } from "./types";

const ENDPOINT = "https://web.archive.org/cdx/search/cdx";
/** The first row names the columns. Without any copy the answer is an empty list. */
const rowsSchema = z.array(z.tuple([z.string(), z.string(), z.string()]));

export function readRows(body: unknown): Snapshot[] {
  return rowsSchema.parse(body).slice(1).flatMap(([timestamp, original, status]) => {
    const date = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/.exec(timestamp);
    if (!date) return [];
    const [, year, month, day, hour, minute, second] = date;
    return [{
      takenAt: `${year}-${month}-${day}T${hour}:${minute}:${second}Z`,
      link: `https://web.archive.org/web/${timestamp}/${original}`,
      status: /^\d{3}$/.test(status) ? status : null,
    }];
  });
}

export async function findCopies(url: string, fetcher: typeof fetch = fetch): Promise<ArchiveResult> {
  const ask = async (options: Record<string, string>, timeoutMs: number) => {
    const query = new URLSearchParams({ url, output: "json", fl: "timestamp,original,statuscode", ...options });
    const { body } = await askService(`${ENDPOINT}?${query}`, { service: "The Wayback Machine", timeoutMs }, fetcher);
    return readRows(body);
  };
  const settled = await Promise.allSettled([
    ask({ limit: "1" }, 20_000),
    ask({ limit: "-1", fastLatest: "true" }, 20_000),
    // Slow for pages with many copies, because the archive reads through all of them.
    ask({ collapse: "timestamp:4" }, 30_000),
  ]);
  const [first, latest, yearly] = settled.map((result) => (result.status === "fulfilled" ? result.value : null));
  const failure = settled.find((result) => result.status === "rejected");
  const checkedAt = new Date().toISOString();
  if (!first && !latest && !yearly) throw failure!.reason;

  const oldest = first?.[0] ?? yearly?.[0] ?? null;
  const newest = latest?.at(-1) ?? yearly?.at(-1) ?? null;
  if (!oldest && !newest) {
    // "Never archived" is only certain when the archive itself said so.
    if (!first && !yearly) throw failure!.reason;
    return { status: "none", url, checkedAt };
  }
  return { status: "found", url, checkedAt, first: oldest, latest: newest, yearly: yearly && yearly.reverse() };
}

/** Partial answers are kept only briefly, so a new try can complete them. */
export const lifetime = (result: ArchiveResult) =>
  result.status === "found" && result.first && result.latest && result.yearly ? 6 * 3_600 : 60;
