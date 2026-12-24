import { z } from "zod";
import { ToolError } from "@/lib/tool-error";
import { askService } from "@/server/service";
import { MAX_NAMES, type Subdomain, type SubdomainResult } from "./types";

const rowsSchema = z.array(z.object({ name_value: z.string(), not_before: z.string() }));
const NAME = /^(\*\.)?([a-z0-9_-]+\.)+[a-z0-9-]+$/;

/** One certificate can list many names, and one name is usually in many certificates. */
export function collectNames(rows: z.infer<typeof rowsSchema>, domain: string): Subdomain[] {
  const newest = new Map<string, string>();
  for (const { name_value, not_before } of rows) {
    // crt.sh gives UTC without saying so.
    const date = /(?:Z|[+-]\d\d:\d\d)$/.test(not_before) ? not_before : `${not_before}Z`;
    for (const line of name_value.split("\n")) {
      const name = line.trim().toLowerCase();
      if (!name.endsWith(`.${domain}`) || !NAME.test(name)) continue;
      const known = newest.get(name);
      if (!known || known < date) newest.set(name, date);
    }
  }
  return [...newest]
    .map(([name, newestCertificate]) => ({ name, newestCertificate }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function findSubdomains(domain: string, fetcher: typeof fetch = fetch, retryAfterMs = 1_500): Promise<SubdomainResult> {
  const url = `https://crt.sh/?q=${encodeURIComponent(`%.${domain}`)}&output=json&deduplicate=Y`;
  const ask = async () => {
    const { body } = await askService(url, { service: "crt.sh", timeoutMs: 25_000, maxBytes: 20_000_000 }, fetcher);
    const names = collectNames(rowsSchema.parse(body), domain);
    return { domain, checkedAt: new Date().toISOString(), total: names.length, names: names.slice(0, MAX_NAMES) };
  };
  try {
    return await ask().catch(async (error) => {
      // crt.sh often fails once and then works.
      if (!(error instanceof ToolError) || error.code !== "upstream_error") throw error;
      await new Promise((resolve) => setTimeout(resolve, retryAfterMs));
      return ask();
    });
  } catch (error) {
    const code = error instanceof ToolError ? error.code : "upstream_error";
    if (code === "upstream_too_large")
      throw new ToolError(502, code, "This domain has too many certificates to list. Try one of its subdomains.");
    throw new ToolError(503, code, "crt.sh is overloaded or down right now, which happens often. Wait a minute, then try again.");
  }
}
