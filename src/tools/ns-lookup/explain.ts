import { queryDns, askDns } from "@/tools/dns-lookup/doh";
import { cleanName, type RecordReport } from "@/tools/dns-lookup/report";

const TIMEOUT_MS = 8_000;
/** More name servers than this are not looked up one by one. */
const MAX_SERVERS = 13;
/** Companies that run DNS, by a pattern in the name of their servers. */
const PROVIDERS: [pattern: RegExp, name: string][] = [
  [/\.ns\.cloudflare\.com$/, "Cloudflare"], [/\.awsdns-\d+\./, "Amazon Route 53"], [/\.(googledomains|google)\.com$/, "Google"], [/\.azure-dns\./, "Microsoft Azure"],
  [/\.(nsone)\.net$/, "NS1"], [/\.akam\.net$/, "Akamai"], [/\.(dnspod\.(com|net)|dnsv\d\.com)$/, "Tencent DNSPod"], [/\.(alidns|hichina)\.com$/, "Alibaba Cloud"],
  [/\.domaincontrol\.com$/, "GoDaddy"], [/\.registrar-servers\.com$/, "Namecheap"], [/\.(dns-parking|hostinger)\.com$/, "Hostinger"], [/\.digitalocean\.com$/, "DigitalOcean"],
  [/\.vercel-dns\.com$/, "Vercel"], [/\.dnsimple(-edge)?\.(com|net|org|io)$/, "DNSimple"], [/\.ultradns\./, "UltraDNS"], [/\.dynect\.net$/, "Oracle Dyn"], [/\.(rumahweb|niagahoster|idwebhost|domainesia|dewaweb|qwords|jagoanhosting)\./, ""],
];

function providerOf(host: string): string | undefined {
  const found = PROVIDERS.find(([pattern]) => pattern.test(`.${host}`));
  if (!found) return undefined;
  if (found[1]) return found[1];
  // Indonesian hosts are known by their own domain.
  const name = found[0].exec(`.${host}`)![1];
  return name[0].toUpperCase() + name.slice(1);
}

export async function explainNs(domain: string, fetcher: typeof fetch = fetch): Promise<RecordReport> {
  const { records, missing } = await askDns(domain, "NS", fetcher);
  const base = { domain, checkedAt: new Date().toISOString() };
  if (missing) return { ...base, status: "not_found" };
  if (records.length === 0)
    return {
      ...base, status: "found", records, remarks: [],
      notice: { tone: "neutral", title: "No name servers of its own", text: "Its records are kept with those of the domain above it. Look up that domain instead." },
    };

  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const servers = await Promise.all(records.map(async ({ value, ttl }, index) => {
    const host = cleanName(value);
    const answers = index < MAX_SERVERS ? await Promise.all((["A", "AAAA"] as const).map((type) => queryDns(host, type, signal, fetcher))) : [];
    const addresses = answers.flatMap((answer) => ("records" in answer ? answer.records.map((record) => record.value) : []));
    // Only a complete answer without any address proves that there is none.
    const isDead = answers.length === 2 && answers.every((answer) => "records" in answer) && addresses.length === 0;
    return { value: host, ttl, addresses, isDead, provider: providerOf(host) };
  }));
  servers.sort((a, b) => a.value.localeCompare(b.value));

  const providers = [...new Set(servers.flatMap(({ provider }) => provider ?? []))];
  const remarks = servers.filter(({ isDead }) => isDead).map(({ value }) => `${value} has no address, so it cannot answer. Remove it or fix its name.`);
  if (servers.length === 1) remarks.push("There is only one name server. When it is down, the website and email of this domain stop working.");
  return {
    ...base, status: "found", remarks,
    records: servers.map(({ value, ttl, addresses, isDead, provider }) => ({
      value, ttl, meaning: [provider, isDead ? "no address" : addresses.join(", ")].filter(Boolean).join(": ") || undefined,
    })),
    notice: { tone: servers.some(({ isDead }) => isDead) ? "danger" : "accent", title: providers.length ? `DNS runs at ${providers.join(" and ")}` : `${servers.length} name server${servers.length === 1 ? "" : "s"}` },
  };
}
