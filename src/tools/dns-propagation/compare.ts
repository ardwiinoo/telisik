import { dnsError, queryDns } from "@/tools/dns-lookup/doh";
import { cleanName } from "@/tools/dns-lookup/report";
import type { PropagationResult, PropagationType } from "./types";

const TIMEOUT_MS = 8_000;
/** Free services that answer JSON without a key. All were tried on 2026-12-24. */
export const RESOLVERS: [name: string, address: string][] = [
  ["Cloudflare", "https://cloudflare-dns.com/dns-query"],
  ["Google", "https://dns.google/resolve"],
  ["AdGuard", "https://unfiltered.adguard-dns.com/resolve"],
  ["DNS.SB", "https://doh.sb/dns-query"],
  ["AliDNS (China)", "https://dns.alidns.com/resolve"],
  ["DNSPod (China)", "https://doh.pub/dns-query"],
];

/** Services write the same answer in different ways and in any order. */
const normalise = (type: PropagationType, value: string) => (type === "TXT" ? value : cleanName(value.trim().replace(/\s+/g, " ")));

export async function comparePropagation(domain: string, type: PropagationType, fetcher: typeof fetch = fetch): Promise<PropagationResult> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const outcomes = await Promise.all(RESOLVERS.map(([, resolver]) => queryDns(domain, type, signal, fetcher, { resolver })));
  const answered = outcomes.flatMap((outcome) => ("records" in outcome ? [outcome] : []));
  if (answered.length === 0) throw dnsError(outcomes.flatMap((outcome) => ("failure" in outcome ? [outcome.failure] : [])));

  const keyOf = (records: string[]) => records.join("\n");
  const answers = RESOLVERS.map(([resolver], index) => {
    const outcome = outcomes[index];
    if (!("records" in outcome)) return { resolver, records: null, ttl: null };
    return {
      resolver,
      records: [...new Set(outcome.records.map(({ value }) => normalise(type, value)))].sort(),
      ttl: outcome.records.length ? Math.max(...outcome.records.map(({ ttl }) => ttl)) : null,
    };
  });
  const votes = new Map<string, number>();
  for (const { records } of answers) if (records) votes.set(keyOf(records), (votes.get(keyOf(records)) ?? 0) + 1);
  const common = [...votes].sort((a, b) => b[1] - a[1])[0][0];

  return {
    domain, type, checkedAt: new Date().toISOString(),
    status: answered.every(({ missing }) => missing) ? "not_found" : votes.size === 1 ? "agree" : "differ",
    answers: answers.map((answer) => ({ ...answer, isCommon: answer.records !== null && keyOf(answer.records) === common })),
  };
}
