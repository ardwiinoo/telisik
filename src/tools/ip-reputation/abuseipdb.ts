import { z } from "zod";
import { askService } from "@/server/service";
import { REPORT_DAYS, type IpReputation } from "./types";

const text = z.string().nullish().transform((value) => value || null);
const schema = z.object({
  data: z.object({
    abuseConfidenceScore: z.number(),
    totalReports: z.number(),
    numDistinctUsers: z.number(),
    lastReportedAt: text,
    isp: text,
    domain: text,
    usageType: text,
    countryCode: text,
    isTor: z.boolean().nullish(),
  }),
});

export async function checkReputation(ip: string, key: string, fetcher: typeof fetch = fetch): Promise<IpReputation> {
  const query = new URLSearchParams({ ipAddress: ip, maxAgeInDays: String(REPORT_DAYS) });
  const { body } = await askService(`https://api.abuseipdb.com/api/v2/check?${query}`, {
    service: "AbuseIPDB",
    statusOf: "abuseipdb",
    headers: { Key: key, Accept: "application/json" },
    quotaMessage: "The daily quota that all Telisik users share is used up. It resets at midnight UTC.",
  }, fetcher);
  const { data } = schema.parse(body);
  return {
    ip,
    checkedAt: new Date().toISOString(),
    score: data.abuseConfidenceScore,
    reports: data.totalReports,
    reporters: data.numDistinctUsers,
    lastReportedAt: data.lastReportedAt,
    provider: data.isp,
    domain: data.domain,
    usage: data.usageType,
    country: data.countryCode,
    tor: data.isTor ?? false,
  };
}
