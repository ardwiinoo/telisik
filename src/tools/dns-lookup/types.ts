export const RECORD_TYPES = ["A", "AAAA", "CNAME", "MX", "NS", "TXT", "SOA", "CAA"] as const;
export type RecordType = (typeof RECORD_TYPES)[number];

export type DnsRecord = { value: string; ttl: number };
export type DnsGroup = { type: RecordType; status: "ok" | "failed"; records: DnsRecord[] };
export type DnsResult = { domain: string; lookedUpAt: string } & (
  | { status: "found"; groups: DnsGroup[] }
  | { status: "not_found" }
);

export const INVALID_DOMAIN = "Enter a domain name, such as example.com.";
