export type SpfAll = "-" | "~" | "?" | "+";
export type Spf = {
  status: "found" | "missing" | "several" | "failed";
  records: string[];
  /** What the record says about servers it does not list. Null when it does not say. */
  all: SpfAll | null;
  /** DNS lookups the record needs. Null when they could not all be followed. */
  lookups: number | null;
  problems: string[];
};
export type Policy = "none" | "quarantine" | "reject";
export type Dmarc = {
  status: "found" | "missing" | "several" | "failed";
  records: string[];
  /** Set when the record of the registered domain is used. */
  inheritedFrom?: string;
  /** What receivers apply. In test mode that is one level below the record. */
  policy: Policy | null;
  percent: number;
  reportsTo: string[];
  problems: string[];
};
export type Mail = {
  status: "found" | "missing" | "refuses" | "failed";
  servers: string[];
};
/** What happens to mail that forges this domain. */
export type Verdict = "rejected" | "marked" | "partly" | "open" | "unknown";
export type EmailAuthResult = { domain: string; checkedAt: string } & (
  | { status: "checked"; verdict: Verdict; spf: Spf; dmarc: Dmarc; mail: Mail }
  | { status: "not_found" }
);
