import { askDns } from "@/tools/dns-lookup/doh";
import type { RecordReport } from "@/tools/dns-lookup/report";
import { plural } from "@/lib/format";

/** Records whose start is defined by a standard or by the service that uses them. */
const PURPOSES: [pattern: RegExp, meaning: string][] = [
  [/^v=spf1(\s|$)/i, "SPF: which servers may send mail for this domain"],
  [/^v=DMARC1\b/i, "DMARC: what to do with forged mail"],
  [/^v=DKIM1\b/i, "DKIM: the key that signs mail"],
  [/^v=BIMI1\b/i, "BIMI: the logo shown next to mail"],
  [/^v=STSv1\b/i, "MTA-STS: mail must be delivered encrypted"],
  [/^v=TLSRPTv1\b/i, "TLS reporting: where to send reports about failed encryption"],
  [/^MS=/i, "Proves to Microsoft 365 that the owner controls the domain"],
  [/^docusign=/i, "Proves to DocuSign that the owner controls the domain"],
  [/^yandex-verification:/i, "Proves to Yandex that the owner controls the domain"],
  [/^stripe-verification=/i, "Proves to Stripe that the owner controls the domain"],
  [/^keybase-site-verification=/i, "Links the domain to a Keybase account"],
];
const NAMES: Record<string, string> = { openai: "OpenAI", github: "GitHub", globalsign: "GlobalSign", onetrust: "OneTrust", hubspot: "HubSpot", mongodb: "MongoDB", "adobe-idp": "Adobe" };

export function purposeOf(value: string): string | undefined {
  const text = value.trim();
  const known = PURPOSES.find(([pattern]) => pattern.test(text));
  if (known) return known[1];
  // Many services use "name-domain-verification=code", so the record itself says whose it is.
  const service = /^_?([a-z0-9]+(?:-idp)?)-(?:domain|site)-verification\b/i.exec(text)?.[1].toLowerCase();
  if (service) return `Proves to ${NAMES[service] ?? service[0].toUpperCase() + service.slice(1)} that the owner controls the domain`;
}

export async function explainTxt(domain: string, fetcher: typeof fetch = fetch): Promise<RecordReport> {
  const { records, missing } = await askDns(domain, "TXT", fetcher);
  const base = { domain, checkedAt: new Date().toISOString() };
  if (missing) return { ...base, status: "not_found" };
  if (records.length === 0)
    return { ...base, status: "found", records, remarks: [], notice: { tone: "neutral", title: "No TXT records" } };

  const explained = records
    .map((record) => ({ ...record, meaning: purposeOf(record.value) }))
    .sort((a, b) => Number(!a.meaning) - Number(!b.meaning) || (a.meaning ?? "").localeCompare(b.meaning ?? "") || a.value.localeCompare(b.value));
  const unknown = explained.filter(({ meaning }) => !meaning).length;
  const remarks: string[] = [];
  if (records.filter(({ value }) => /^v=spf1(\s|$)/i.test(value.trim())).length > 1) remarks.push("There is more than one SPF record. Only one is allowed, so receivers treat SPF as broken.");
  if (explained.some(({ meaning }) => meaning?.startsWith("Proves"))) remarks.push("Verification records show which services the owner uses. Old ones can be removed when a service is no longer in use.");
  return {
    ...base, status: "found", records: explained, remarks,
    notice: { tone: "accent", title: plural(records.length, "TXT record"), text: unknown > 0 ? `The purpose of ${unknown === records.length ? "none of them" : `${unknown} of them`} ${unknown === records.length ? "is known" : "is not known"}.` : undefined },
  };
}
