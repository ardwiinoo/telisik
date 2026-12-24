export type ScanStarted = { scanId: string };
export type ScanReport = {
  /** Address the scan ended on. */
  url: string;
  title: string | null;
  status: string | null;
  server: string | null;
  ip: string | null;
  country: string | null;
  malicious: boolean;
  /** -100 (harmless) to 100 (malicious). */
  score: number;
  brands: string[];
  categories: string[];
  screenshotUrl: string | null;
};
export type ScanProgress = { status: "pending" } | { status: "done"; report: ScanReport };

export type ScanResult = { asked: string; checkedAt: string; reportUrl: string } & ({ status: "slow" } | { status: "done"; report: ScanReport });
export const reportUrl = (scanId: string) => `https://urlscan.io/result/${scanId}/`;
