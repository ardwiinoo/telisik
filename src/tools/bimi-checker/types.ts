import type { Policy } from "@/tools/email-auth-checker/types";

/** `blocks`: mail apps do not show the logo until this is fixed. */
export type Finding = { text: string; blocks: boolean };
export type BimiResult = { domain: string; checkedAt: string } & (
  | { status: "missing" }
  /** The owner chose to show no logo. */
  | { status: "declined"; record: string }
  | {
      status: "found";
      record: string;
      /** Set when the record of the registered domain is used. */
      inheritedFrom?: string;
      logoUrl: string | null;
      policy: Policy | null;
      certificate: { url: string; issuer: string | null; validTo: string | null } | null;
      findings: Finding[];
    }
);
