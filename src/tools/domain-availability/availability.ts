import { ToolError } from "@/lib/tool-error";
import { queryDns } from "@/tools/dns-lookup/doh";
import { registeredPart } from "@/tools/whois/rdap";
import type { RegistryAnswer } from "@/tools/whois/types";
import { ENDINGS, type AvailabilityResult, type NameStatus } from "./types";

const DNS_TIMEOUT_MS = 6_000;

type AskRegistry = (domain: string) => Promise<RegistryAnswer>;

async function checkName(domain: string, askRegistry: AskRegistry, fetcher: typeof fetch): Promise<NameStatus> {
  // A name with name servers is taken. That spares the registry a question.
  const dns = await queryDns(domain, "NS", AbortSignal.timeout(DNS_TIMEOUT_MS), fetcher);
  if ("records" in dns && dns.records.length > 0) return { domain, status: "taken" };
  try {
    const answer = await askRegistry(domain);
    if (answer.status === "no_rdap") return { domain, status: "unknown", reason: `The registry of .${answer.ending} has no public lookup` };
    return { domain, status: answer.status === "found" ? "taken" : "free" };
  } catch (error) {
    return { domain, status: "unknown", reason: error instanceof ToolError && error.code === "upstream_timeout" ? "The registry took too long to answer" : "The registry did not answer" };
  }
}

export async function checkAvailability(asked: string, askRegistry: AskRegistry, fetcher: typeof fetch = fetch): Promise<AvailabilityResult> {
  const domains = asked.includes(".") ? [registeredPart(asked)] : ENDINGS.map((ending) => `${asked}.${ending}`);
  const names = await Promise.all(domains.map((domain) => checkName(domain, askRegistry, fetcher)));
  return { asked, checkedAt: new Date().toISOString(), names };
}
