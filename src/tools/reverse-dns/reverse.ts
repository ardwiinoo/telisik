import { parseIp } from "@/lib/ip";
import { askDns, queryDns } from "@/tools/dns-lookup/doh";
import { cleanName } from "@/tools/dns-lookup/report";
import type { ReverseResult } from "./types";

const TIMEOUT_MS = 8_000;
/** Some addresses have hundreds of names. */
const MAX_NAMES = 20;

/** The name under which the owner of an address publishes its host name. */
export function reverseName(ip: string): string {
  if (!ip.includes(":")) return `${ip.split(".").reverse().join(".")}.in-addr.arpa`;
  const [start, end] = ip.split("::").map((half) => half.split(":").filter(Boolean));
  const groups = end ? [...start, ...Array<string>(8 - start.length - end.length).fill("0"), ...end] : start;
  return `${[...groups.map((group) => group.padStart(4, "0")).join("")].reverse().join(".")}.ip6.arpa`;
}

export async function lookupReverse(ip: string, fetcher: typeof fetch = fetch): Promise<ReverseResult> {
  const { records } = await askDns(reverseName(ip), "PTR", fetcher);
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const names = await Promise.all(records.slice(0, MAX_NAMES).map(async ({ value, ttl }) => {
    const name = cleanName(value);
    const answer = await queryDns(name, ip.includes(":") ? "AAAA" : "A", signal, fetcher);
    return { name, ttl, confirmed: "failure" in answer ? null : answer.records.some((record) => parseIp(record.value) === ip) };
  }));
  return { ip, checkedAt: new Date().toISOString(), names };
}
