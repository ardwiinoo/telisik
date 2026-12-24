import type { Detection, InputKind } from "@/lib/detect-input";

// Metadata only. The browser loads this file on every page, so do not import
// tool components or server code here.

export const CATEGORIES = [
  "Domain",
  "Email",
  "Network",
  "Anti-fraud",
  "Website",
  "Username",
  "Account",
  "File",
  "Developer",
  "Research",
  "Guide",
] as const;

export type ToolMeta = {
  slug: string;
  name: string;
  summary: string;
  category: (typeof CATEGORIES)[number];
  /** Kinds of home page input this tool is suggested for. */
  accepts: InputKind[];
  runsIn: "browser" | "server" | "both";
  /** Third-party service it depends on, or null when it needs none. */
  service: string | null;
  /** The service only works with an API key, which may be missing. */
  needsKey?: true;
  available: boolean;
};

export const TOOLS: ToolMeta[] = [
  { slug: "dns-lookup", name: "DNS Lookup", summary: "See where a domain points and who runs its DNS and email.", category: "Domain", accepts: ["domain"], runsIn: "server", service: "Cloudflare DoH", available: true },
  { slug: "whois", name: "WHOIS / RDAP", summary: "Find out when a domain was registered and through whom.", category: "Domain", accepts: ["domain"], runsIn: "server", service: "domain registries (RDAP)", available: false },
  { slug: "subdomain-finder", name: "Subdomain Finder", summary: "List subdomains seen in public certificates.", category: "Domain", accepts: ["domain"], runsIn: "server", service: "crt.sh", available: false },
  { slug: "email-auth-checker", name: "SPF/DMARC Checker", summary: "Check whether a domain is protected against email spoofing.", category: "Email", accepts: ["domain"], runsIn: "server", service: "Cloudflare DoH", available: false },
  { slug: "email-header-analyzer", name: "Email Header Analyzer", summary: "Trace the route an email took and spot forged senders.", category: "Email", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "ip-info", name: "IP Info", summary: "See open ports and known weaknesses of an IP address.", category: "Network", accepts: ["ip"], runsIn: "server", service: "Shodan InternetDB", available: false },
  { slug: "ip-reputation", name: "IP Reputation", summary: "Check whether an IP address was reported for abuse.", category: "Network", accepts: ["ip"], runsIn: "server", service: "AbuseIPDB", needsKey: true, available: false },
  { slug: "url-scanner", name: "URL Scanner", summary: "Open a suspicious link in a remote browser instead of yours.", category: "Anti-fraud", accepts: ["url", "domain"], runsIn: "server", service: "urlscan.io", needsKey: true, available: false },
  { slug: "file-hash-checker", name: "File Hash Checker", summary: "Check a file against known malware without uploading it.", category: "Anti-fraud", accepts: [], runsIn: "both", service: "VirusTotal", needsKey: true, available: false },
  { slug: "short-link-expander", name: "Short Link Expander", summary: "See where a short link leads before opening it.", category: "Anti-fraud", accepts: ["url"], runsIn: "server", service: null, available: false },
  { slug: "security-headers", name: "Security Headers", summary: "Check which browser protections a website turns on.", category: "Website", accepts: ["url", "domain"], runsIn: "server", service: null, available: false },
  { slug: "tech-detector", name: "Tech Detector", summary: "Identify the software a website is built with.", category: "Website", accepts: ["url", "domain"], runsIn: "server", service: null, available: false },
  { slug: "web-archive", name: "Web Archive", summary: "Find older copies of a web page.", category: "Website", accepts: ["url", "domain"], runsIn: "server", service: "Wayback Machine", available: false },
  { slug: "username-checker", name: "Username Checker", summary: "See which sites have an account with a given username.", category: "Username", accepts: ["username"], runsIn: "server", service: "Many sites", available: false },
  { slug: "password-breach-check", name: "Password Breach Check", summary: "Check whether a password has appeared in a data breach.", category: "Account", accepts: [], runsIn: "browser", service: "Pwned Passwords", available: true },
  { slug: "password-generator", name: "Password Generator", summary: "Create a strong random password.", category: "Account", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "exif-reader", name: "EXIF Reader & Remover", summary: "See and remove hidden data in a photo, such as its location.", category: "File", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "jwt-decoder", name: "JWT Decoder", summary: "Read the contents and expiry of a JSON Web Token.", category: "Developer", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "dork-builder", name: "Dork Builder", summary: "Build precise search engine queries.", category: "Research", accepts: [], runsIn: "browser", service: null, available: true },
  { slug: "lost-phone-guide", name: "Lost Phone Guide", summary: "Steps to secure your accounts after losing your phone.", category: "Guide", accepts: [], runsIn: "browser", service: null, available: true },
];

export const findTool = (slug: string) => TOOLS.find((tool) => tool.slug === slug);

export type Suggestion = { tool: ToolMeta; input: string };

/** Tools that fit the input, available ones first, each with the input in the form it takes. */
export function suggestTools({ kind, value, domain }: Detection): Suggestion[] {
  return TOOLS.flatMap((tool): Suggestion[] => {
    if (tool.accepts.includes(kind)) return [{ tool, input: value }];
    if (domain && tool.accepts.includes("domain")) return [{ tool, input: domain }];
    return [];
  }).sort((a, b) => Number(b.tool.available) - Number(a.tool.available));
}

/** The input goes in the fragment, which browsers never send to the server. */
export const toolHref = (slug: string, input?: string) =>
  `/tools/${slug}${input ? `#q=${encodeURIComponent(input)}` : ""}`;

/** Tells visitors where their input goes. */
export function processingNote({ runsIn, service }: ToolMeta): string {
  if (runsIn === "server") return `Runs on Telisik's server${service ? ` and uses ${service}` : ""}.`;
  if (runsIn === "both") return `Runs partly in your browser and partly on Telisik's server${service ? `, using ${service}` : ""}.`;
  return service
    ? `Runs in your browser and uses ${service}.`
    : "Runs in your browser. Nothing you enter is sent anywhere.";
}
