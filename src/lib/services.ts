// Read by the browser and the server, so no server code here.

export type Service = {
  id: string;
  name: string;
  /** Services with a quota are not checked. Their status comes from what users look up. */
  hasQuota?: true;
  /** Slugs of the tools that depend on it. */
  tools: string[];
};

const REGISTRY_TOOLS = ["whois", "domain-age", "domain-availability", "job-offer-checker"];

const LIST = [
  {
    id: "cloudflare-dns",
    name: "Cloudflare DoH",
    tools: ["dns-lookup", "mx-lookup", "txt-lookup", "ns-lookup", "caa-lookup", "reverse-dns", "dnssec-checker", "domain-availability", "email-auth-checker", "dkim-checker", "bimi-checker", "email-blocklist-checker", "lookalike-domains", "asn-lookup"],
  },
  { id: "registry-com", name: "Registry of .com", tools: REGISTRY_TOOLS },
  { id: "registry-id", name: "Registry of .id", tools: REGISTRY_TOOLS },
  { id: "crt-sh", name: "crt.sh", tools: ["subdomain-finder"] },
  { id: "internetdb", name: "Shodan InternetDB", tools: ["ip-info"] },
  { id: "ripestat", name: "RIPEstat", tools: ["asn-lookup"] },
  { id: "team-cymru", name: "Team Cymru", tools: ["asn-lookup"] },
  { id: "hstspreload", name: "hstspreload.org", tools: ["hsts-checker"] },
  { id: "wayback", name: "Wayback Machine", tools: ["web-archive"] },
  { id: "pwned-passwords", name: "Pwned Passwords", tools: ["password-breach-check"] },
  { id: "tiktok", name: "TikTok", tools: ["social-account-checker"] },
  { id: "abuseipdb", name: "AbuseIPDB", hasQuota: true, tools: ["ip-reputation"] },
  { id: "urlscan", name: "urlscan.io", hasQuota: true, tools: ["url-scanner"] },
  { id: "virustotal", name: "VirusTotal", hasQuota: true, tools: ["file-hash-checker"] },
] as const satisfies Service[];

export type ServiceId = (typeof LIST)[number]["id"];
export const SERVICES: readonly (Service & { id: ServiceId })[] = LIST;

/** They ask many services at once and show each answer, so one status would say nothing. */
export const ASKS_MANY = ["dns-propagation", "username-checker"];

export const servicesOf = (slug: string) => SERVICES.filter(({ tools }) => tools.includes(slug));

export type Status = "up" | "slow" | "down" | "unknown" | "not-configured";
export type ServiceState = { id: ServiceId; status: Status; latencyMs: number | null; checkedAt: string | null };
export type ServicesAnswer = {
  /** Slugs of tools that cannot work, because Telisik has no key for their service. */
  notConfigured: string[];
  /** Null when the statuses could not be read. */
  services: ServiceState[] | null;
};

export const STATUS_LABELS: Record<Status, string> = { up: "Up", slow: "Slow", down: "Down", unknown: "Not checked", "not-configured": "Not configured" };

/** As in "3 minutes ago". */
export function timeAgo(moment: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(moment)) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return minutes === 1 ? "1 minute ago" : `${minutes} minutes ago`;
  const hours = Math.floor(minutes / 60);
  return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
}
