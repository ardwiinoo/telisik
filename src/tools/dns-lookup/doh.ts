import { z } from "zod";
import { ToolError } from "@/lib/tool-error";
import { RECORD_TYPES, type DnsGroup, type DnsRecord, type DnsResult, type RecordType } from "./types";

const CLOUDFLARE = "https://cloudflare-dns.com/dns-query";
const TIMEOUT_MS = 8_000;
/** What other tools ask for besides the types DNS Lookup shows. */
export type LookupType = RecordType | "PTR" | "DS" | "DNSKEY";
const TYPE_NUMBER: Record<LookupType, number> = {
  A: 1, AAAA: 28, CNAME: 5, MX: 15, NS: 2, TXT: 16, SOA: 6, CAA: 257, PTR: 12, DS: 43, DNSKEY: 48,
};
const NO_ERROR = 0;
const SERVER_FAILURE = 2;
const NAME_ERROR = 3;

const answerSchema = z.object({
  Status: z.number(),
  AD: z.boolean().default(false),
  Answer: z.array(z.object({ type: z.number(), TTL: z.number(), data: z.string() })).default([]),
});

/** "refused" means that the resolver itself could not get a trustworthy answer. */
type Failure = "timeout" | "rate_limited" | "refused" | "error";
/** `validated`: the resolver checked the DNSSEC signatures. */
export type DnsOutcome = { records: DnsRecord[]; missing: boolean; validated: boolean } | { failure: Failure };

/** TXT data arrives as one or more quoted strings that together form one value. */
export function decodeTxt(data: string): string {
  const parts = [...data.matchAll(/"((?:[^"\\]|\\.)*)"/g)];
  if (parts.length === 0) return data;
  return parts.map(([, part]) => part.replace(/\\(["\\])/g, "$1")).join("");
}

/** Asks for one type of record. Never throws, so one failure does not hide the other answers. */
export async function queryDns(
  domain: string,
  type: LookupType,
  signal: AbortSignal,
  fetcher: typeof fetch = fetch,
  { resolver = CLOUDFLARE, skipValidation = false } = {},
): Promise<DnsOutcome> {
  try {
    const response = await fetcher(`${resolver}?name=${encodeURIComponent(domain)}&type=${type}${skipValidation ? "&cd=1" : ""}`, {
      headers: { accept: "application/dns-json" },
      cache: "no-store",
      signal,
    });
    if (response.status === 429) return { failure: "rate_limited" };
    if (!response.ok) return { failure: "error" };

    const { Status, AD, Answer } = answerSchema.parse(await response.json());
    if (Status === SERVER_FAILURE) return { failure: "refused" };
    if (Status !== NO_ERROR && Status !== NAME_ERROR) return { failure: "error" };
    return {
      // An answer can include the CNAMEs that led to it, so keep only the asked type.
      records: Answer.filter((a) => a.type === TYPE_NUMBER[type]).map((a) => ({
        value: type === "TXT" ? decodeTxt(a.data) : a.data,
        ttl: a.TTL,
      })),
      // With an alias in the answer, it is the target that is missing, not this name.
      missing: Status === NAME_ERROR && Answer.length === 0,
      validated: AD,
    };
  } catch {
    return { failure: signal.aborted ? "timeout" : "error" };
  }
}

export async function lookupDns(
  domain: string,
  fetcher: typeof fetch = fetch,
  timeoutMs = TIMEOUT_MS,
): Promise<DnsResult> {
  const signal = AbortSignal.timeout(timeoutMs);
  const outcomes = await Promise.all(
    RECORD_TYPES.map((type) => queryDns(domain, type, signal, fetcher)),
  );

  const failures = outcomes.flatMap((o) => ("failure" in o ? [o.failure] : []));
  if (failures.length === outcomes.length) throw dnsError(failures);

  const lookedUpAt = new Date().toISOString();
  if (outcomes.some((o) => "missing" in o && o.missing))
    return { status: "not_found", domain, lookedUpAt };

  const groups = outcomes.map((outcome, i): DnsGroup => {
    const type = RECORD_TYPES[i];
    return "failure" in outcome
      ? { type, status: "failed", records: [] }
      : { type, status: "ok", records: outcome.records };
  });
  return { status: "found", domain, lookedUpAt, groups };
}

/** One answer, or an error for the user. */
export async function askDns(domain: string, type: LookupType, fetcher: typeof fetch = fetch) {
  const outcome = await queryDns(domain, type, AbortSignal.timeout(TIMEOUT_MS), fetcher);
  if ("failure" in outcome) throw dnsError([outcome.failure]);
  return outcome;
}

export function dnsError(failures: Failure[]): ToolError {
  if (failures.includes("rate_limited"))
    return new ToolError(503, "upstream_rate_limited", "The DNS service is limiting our requests. Wait a minute, then try again.");
  if (failures.includes("timeout"))
    return new ToolError(504, "upstream_timeout", "The DNS service took too long to answer. Try again in a moment.");
  if (failures.every((failure) => failure === "refused"))
    return new ToolError(502, "dns_broken", "The DNS of this domain does not answer correctly. Its name servers may be down, or its DNSSEC may be broken.");
  return new ToolError(502, "upstream_error", "The DNS service is having problems. Try again in a moment.");
}
