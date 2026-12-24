export const REPORT_DAYS = 90;
export type IpReputation = {
  ip: string;
  checkedAt: string;
  /** 0 to 100, how sure AbuseIPDB is that the address is used for abuse. */
  score: number;
  reports: number;
  reporters: number;
  lastReportedAt: string | null;
  provider: string | null;
  domain: string | null;
  usage: string | null;
  country: string | null;
  tor: boolean;
};

export type Level = "none" | "low" | "medium" | "high";
export function levelOf({ score, reports }: Pick<IpReputation, "score" | "reports">): Level {
  if (score >= 75) return "high";
  if (score >= 25) return "medium";
  return score > 0 || reports > 0 ? "low" : "none";
}
