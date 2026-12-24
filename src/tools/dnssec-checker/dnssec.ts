import { dnsError, queryDns, type DnsOutcome, type LookupType } from "@/tools/dns-lookup/doh";
import type { DnssecKey, DnssecLink, DnssecResult } from "./types";

const TIMEOUT_MS = 8_000;
const ALGORITHMS: Record<number, string> = {
  1: "RSA/MD5", 3: "DSA", 5: "RSA/SHA-1", 6: "DSA", 7: "RSA/SHA-1", 8: "RSA/SHA-256", 10: "RSA/SHA-512", 12: "GOST", 13: "ECDSA P-256", 14: "ECDSA P-384", 15: "Ed25519", 16: "Ed448",
};
/** RFC 9904 and RFC 9905 advise against these. */
const OUTDATED_ALGORITHMS = [1, 3, 5, 6, 7, 12];
const DIGESTS: Record<number, string> = { 1: "SHA-1", 2: "SHA-256", 3: "GOST", 4: "SHA-384" };
const OUTDATED_DIGESTS = [1, 3];
const algorithmName = (id: number) => ALGORITHMS[id] ?? `algorithm ${id}`;

/** The number that DS records use to point to a key (RFC 4034, appendix B). */
export function keyTag(flags: number, protocol: number, algorithm: number, key: string): number {
  const data = [flags >> 8, flags & 255, protocol, algorithm, ...Buffer.from(key, "base64")];
  let sum = 0;
  data.forEach((byte, index) => (sum += index % 2 ? byte : byte << 8));
  return (sum + (sum >>> 16)) & 0xffff;
}

export function readKey(record: string): DnssecKey | null {
  const match = /^(\d+) (\d+) (\d+) ([A-Za-z0-9+/=\s]+)$/.exec(record.trim());
  if (!match) return null;
  const [flags, protocol, algorithm] = match.slice(1, 4).map(Number);
  // Bit 7 marks a key for DNSSEC, bit 15 one that a DS record points to.
  if (!(flags & 256)) return null;
  return { tag: keyTag(flags, protocol, algorithm, match[4]), algorithm: algorithmName(algorithm), role: flags & 1 ? "signs the keys" : "signs the records", isOutdated: OUTDATED_ALGORITHMS.includes(algorithm) };
}

export function readLink(record: string, keys: DnssecKey[]): DnssecLink | null {
  const match = /^(\d+) (\d+) (\d+) [0-9a-f\s]+$/i.exec(record.trim());
  if (!match) return null;
  const [tag, algorithm, digest] = match.slice(1).map(Number);
  return { tag, algorithm: algorithmName(algorithm), digest: DIGESTS[digest] ?? `digest ${digest}`, hasKey: keys.some((key) => key.tag === tag), isOutdated: OUTDATED_ALGORITHMS.includes(algorithm) || OUTDATED_DIGESTS.includes(digest) };
}

export async function checkDnssec(domain: string, fetcher: typeof fetch = fetch): Promise<DnssecResult> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const ask = (type: LookupType, skipValidation: boolean) => queryDns(domain, type, signal, fetcher, { skipValidation });
  // Keys and links are read without validation, because a broken domain has them too.
  const [validated, plain, dnskey, ds] = await Promise.all([ask("SOA", false), ask("SOA", true), ask("DNSKEY", true), ask("DS", true)]);
  const base = { domain, checkedAt: new Date().toISOString() };
  if ("missing" in plain && plain.missing) return { ...base, status: "not_found" };

  const failures = [plain, dnskey, ds].flatMap((outcome) => ("failure" in outcome ? [outcome.failure] : []));
  // Without these answers, "not signed" would be a guess.
  if (failures.length > 0) throw dnsError(failures);
  const keys = values(dnskey).flatMap((record) => readKey(record) ?? []);
  const links = values(ds).flatMap((record) => readLink(record, keys) ?? []);

  if ("failure" in validated) {
    if (validated.failure !== "refused") throw dnsError([validated.failure]);
    return { ...base, status: "broken", keys, links };
  }
  const status = links.length === 0 ? (keys.length > 0 ? "unlinked" : "unsigned") : validated.validated ? "valid" : "unclear";
  return { ...base, status, keys, links };
}

const values = (outcome: DnsOutcome) => ("records" in outcome ? outcome.records.map((record) => record.value) : []);
