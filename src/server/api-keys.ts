import { ToolError } from "@/lib/tool-error";

/** Tools that cannot work without a key from their third party. */
export const API_KEYS = {
  "ip-reputation": "ABUSEIPDB_API_KEY",
  "url-scanner": "URLSCAN_API_KEY",
  "file-hash-checker": "VIRUSTOTAL_API_KEY",
} as const;

type Source = Record<string, string | undefined>;
const read = (name: string, source: Source) => source[name]?.trim() || undefined;

export const notConfigured = (source: Source = process.env) =>
  Object.entries(API_KEYS)
    .filter(([, name]) => !read(name, source))
    .map(([slug, name]) => ({ slug, name }));

export function requireApiKey(slug: keyof typeof API_KEYS, source: Source = process.env): string {
  const key = read(API_KEYS[slug], source);
  if (!key)
    throw new ToolError(503, "not_configured", "Not configured: Telisik has no access to this tool's service yet, so it cannot give results.");
  return key;
}
