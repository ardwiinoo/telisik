import { parseDomain } from "@/lib/domain";
import { parseIp } from "@/lib/ip";

/** Services and the name to include, all seen in DNS on 2026-12-24. */
export const PROVIDERS = [
  { name: "Google Workspace", include: "_spf.google.com" },
  { name: "Microsoft 365", include: "spf.protection.outlook.com" },
  { name: "Zoho Mail", include: "zohomail.com" },
  { name: "Proton Mail", include: "_spf.protonmail.ch" },
  { name: "Fastmail", include: "spf.messagingengine.com" },
  { name: "Hostinger", include: "_spf.mail.hostinger.com" },
  { name: "Titan", include: "spf.titan.email" },
  { name: "Cloudflare Email Routing", include: "_spf.mx.cloudflare.net" },
  { name: "Amazon SES", include: "amazonses.com" },
  { name: "SendGrid", include: "sendgrid.net" },
  { name: "Mailgun", include: "mailgun.org" },
  { name: "Mailchimp", include: "servers.mcsv.net" },
  { name: "Mailjet", include: "spf.mailjet.com" },
  { name: "Brevo", include: "spf.brevo.com" },
] as const;

export type SpfForm = {
  includes: string[];
  /** The servers in the A and MX records of the domain. */
  website: boolean;
  mailServers: boolean;
  addresses: string;
  others: string;
  rest: "soft" | "fail";
};
export type SpfRecord = { record: string; lookups: number; wrongAddresses: string[]; wrongDomains: string[] };

const LOOKUP_LIMIT = 10;
/** Longest text in one string of a TXT record. */
const STRING_LIMIT = 255;
const wordsOf = (text: string) => text.split(/[\s,;]+/).filter(Boolean);

/** An address or a range such as 203.0.113.0/24, in the form SPF uses. */
export function addressTerm(text: string): string | null {
  const [address, size, ...rest] = text.replace(/^ip[46]:/i, "").split("/");
  const ip = parseIp(address);
  if (!ip || rest.length > 0) return null;
  const isV6 = ip.includes(":");
  if (size !== undefined && (!/^\d{1,3}$/.test(size) || Number(size) < 1 || Number(size) > (isV6 ? 128 : 32))) return null;
  return `${isV6 ? "ip6" : "ip4"}:${ip}${size === undefined ? "" : `/${Number(size)}`}`;
}

export function buildSpf({ includes, website, mailServers, addresses, others, rest }: SpfForm): SpfRecord {
  const wrongAddresses: string[] = [], wrongDomains: string[] = [];
  const ips = wordsOf(addresses).flatMap((text) => addressTerm(text) ?? (wrongAddresses.push(text), []));
  const domains = wordsOf(others).flatMap((text) => parseDomain(text.replace(/^include:/i, "")) ?? (wrongDomains.push(text), []));
  const names = [...new Set([...includes, ...domains])];
  // Addresses come first, because receivers can check them without a lookup.
  const terms = [...new Set(ips), ...(website ? ["a"] : []), ...(mailServers ? ["mx"] : []), ...names.map((name) => `include:${name}`)];
  const record = ["v=spf1", ...terms, terms.length === 0 || rest === "fail" ? "-all" : "~all"].join(" ");
  return { record, lookups: names.length + Number(website) + Number(mailServers), wrongAddresses, wrongDomains };
}

export function spfRemarks({ record, lookups }: SpfRecord): string[] {
  const remarks: string[] = [];
  if (lookups > LOOKUP_LIMIT) remarks.push(`This needs at least ${lookups} DNS lookups. The limit is ${LOOKUP_LIMIT}, so receivers may ignore the record. Remove services you do not use.`);
  else if (lookups > 0) remarks.push("Each service can need more lookups than one, and the limit for all together is 10. Check the domain with SPF/DMARC Checker after publishing.");
  if (record.length > STRING_LIMIT) remarks.push(`The record has ${record.length} characters. DNS stores at most ${STRING_LIMIT} in one string, so your DNS service has to split it. Most do that by themselves.`);
  return remarks;
}
