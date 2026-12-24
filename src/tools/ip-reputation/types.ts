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
