import { z } from "zod";
import { askService } from "@/server/service";
import type { HashResult } from "./types";

const count = z.number().catch(0);
const schema = z.object({
  data: z.object({
    attributes: z.object({
      sha256: z.string().regex(/^[0-9a-f]{64}$/i),
      last_analysis_stats: z.object({ malicious: z.number(), suspicious: count, undetected: count, harmless: count }),
      last_analysis_date: z.number().nullish().catch(null),
      type_description: z.string().nullish().catch(null),
      popular_threat_classification: z.object({ suggested_threat_label: z.string().nullish() }).nullish().catch(null),
    }),
  }),
});

export async function checkHash(hash: string, key: string, fetcher: typeof fetch = fetch): Promise<HashResult> {
  const { status, body } = await askService(`https://www.virustotal.com/api/v3/files/${hash}`, {
    service: "VirusTotal",
    statusOf: "virustotal",
    headers: { "x-apikey": key },
    expect: [404],
    quotaMessage: "The VirusTotal quota that all Telisik users share is used up for now. Wait a minute, then try again. If it still fails, the daily quota resets at midnight UTC.",
  }, fetcher);
  const checkedAt = new Date().toISOString();
  if (status === 404) return { status: "unknown", hash, checkedAt };
  const { attributes: file } = schema.parse(body).data;
  const { malicious, suspicious, undetected, harmless } = file.last_analysis_stats;
  return {
    status: "known", hash, checkedAt,
    sha256: file.sha256.toLowerCase(),
    flagged: malicious + suspicious,
    engines: malicious + suspicious + undetected + harmless,
    threat: file.popular_threat_classification?.suggested_threat_label ?? null,
    type: file.type_description ?? null,
    analysedAt: file.last_analysis_date ? new Date(file.last_analysis_date * 1_000).toISOString() : null,
  };
}
