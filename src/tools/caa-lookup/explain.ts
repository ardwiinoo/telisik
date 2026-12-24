import { askDns } from "@/tools/dns-lookup/doh";
import type { RecordReport } from "@/tools/dns-lookup/report";

type Caa = { critical: boolean; tag: string; value: string };

export function parseCaa(record: string): Caa | null {
  const match = /^(\d+)\s+([a-z0-9]+)\s+"?([^"]*)"?$/i.exec(record.trim());
  return match && { critical: Number(match[1]) >= 128, tag: match[2].toLowerCase(), value: match[3].trim() };
}

/** The certificate authority in front of any settings. Empty when the record allows nobody. */
const issuerOf = (value: string) => value.split(";")[0].trim().toLowerCase();

function meaningOf(caa: Caa | null): string | undefined {
  if (!caa) return undefined;
  const issuer = issuerOf(caa.value);
  switch (caa.tag) {
    case "issue": return issuer ? `${issuer} may make certificates` : "Nobody may make certificates";
    case "issuewild": return issuer ? `${issuer} may make wildcard certificates` : "Nobody may make wildcard certificates";
    case "issuemail": return issuer ? `${issuer} may make certificates for signed email` : "Nobody may make certificates for signed email";
    case "issuevmc": return issuer ? `${issuer} may make certificates for the logo in email` : "Nobody may make certificates for the logo in email";
    case "iodef": return "Where to report a request that breaks these rules";
    case "contactemail": case "contactphone": return "Contact of the domain owner";
    default: return caa.critical ? "Unknown, but marked as required, so no certificate can be made" : undefined;
  }
}

export async function explainCaa(domain: string, fetcher: typeof fetch = fetch): Promise<RecordReport> {
  const checkedAt = new Date().toISOString();
  // A certificate authority climbs up until it finds records (RFC 8659).
  const labels = domain.split(".");
  let source = domain;
  let records: { value: string; ttl: number }[] = [];
  for (let i = 0; i < labels.length && records.length === 0; i++) {
    source = labels.slice(i).join(".");
    const answer = await askDns(source, "CAA", fetcher);
    if (i === 0 && answer.missing) return { status: "not_found", domain, checkedAt };
    records = answer.records;
  }
  if (records.length === 0)
    return {
      status: "found", domain, checkedAt, records, remarks: [],
      notice: { tone: "neutral", title: "Any certificate authority may make certificates", text: "There is no CAA record. That is common and not a fault. Adding one makes it harder to get a false certificate for this domain." },
    };

  const rules = records.map(({ value }) => parseCaa(value));
  const allowed = (tag: string) => [...new Set(rules.flatMap((rule) => (rule?.tag === tag ? issuerOf(rule.value) : [])))].filter(Boolean);
  const issuers = allowed("issue");
  const hasIssue = rules.some((rule) => rule?.tag === "issue");
  const remarks: string[] = [];
  if (source !== domain) remarks.push(`${domain} has no CAA record of its own. These rules come from ${source} and apply to it.`);
  if (hasIssue && !rules.some((rule) => rule?.tag === "issuewild")) remarks.push("There is no separate rule for wildcard certificates, so the same rules apply to them.");
  if (!hasIssue) remarks.push("There is no issue rule, so anyone may still make ordinary certificates.");
  return {
    status: "found", domain, checkedAt, remarks,
    records: records.map((record, index) => ({ ...record, meaning: meaningOf(rules[index]) })),
    notice: !hasIssue ? { tone: "neutral", title: "Ordinary certificates are not limited" }
      : issuers.length === 0 ? { tone: "accent", title: "Nobody may make certificates for this domain" }
      : { tone: "accent", title: `Only ${issuers.length === 1 ? issuers[0] : `${issuers.length} certificate authorities`} may make certificates`, text: issuers.length > 1 ? `${issuers.join(", ")}.` : undefined },
  };
}
