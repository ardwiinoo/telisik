import { z } from "zod";
import { countryName, formatDate, plural } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";
import { askService } from "@/server/service";
import { askDns } from "@/tools/dns-lookup/doh";
import { reverseName } from "@/tools/reverse-dns/reverse";

const MAX_PREFIXES = 100;
const REGISTRIES: Record<string, string> = { arin: "ARIN, North America", ripencc: "RIPE NCC, Europe and the Middle East", apnic: "APNIC, Asia and the Pacific", lacnic: "LACNIC, Latin America", afrinic: "AFRINIC, Africa" };

type Row = { label: string; value: string };
const split = (text: string) => text.split("|").map((part) => part.trim());

/** "15169 | US | arin | 2000-03-30 | GOOGLE - Google LLC, US" */
async function describeNetwork(asn: string, fetcher: typeof fetch) {
  const { records } = await askDns(`${asn}.asn.cymru.com`, "TXT", fetcher);
  if (records.length === 0) return null;
  const [, country, registry, date, name = ""] = split(records[0].value);
  return { asn, country, registry, date, name: name.replace(/,\s*[A-Z]{2}$/, "") || "no name" };
}

const originRows = (country: string, registry: string, date: string): Row[] => [
  ...(country ? [{ label: "Registered in", value: countryName(country) }] : []),
  ...(registry ? [{ label: "Registry", value: REGISTRIES[registry] ?? registry }] : []),
  ...(date ? [{ label: "Registered on", value: formatDate(date) }] : []),
];

export const lookUpNetwork = (input: string, fetcher: typeof fetch = fetch) => (input.startsWith("AS") ? lookUpAsn(input, fetcher) : lookUpAddress(input, fetcher));

async function lookUpAddress(ip: string, fetcher: typeof fetch): Promise<Report> {
  const isV6 = ip.includes(":");
  const name = reverseName(ip).replace(/\.(in-addr|ip6)\.arpa$/, isV6 ? ".origin6.asn.cymru.com" : ".origin.asn.cymru.com");
  const { records } = await askDns(name, "TXT", fetcher);
  if (records.length === 0)
    return makeReport(ip, { notice: { tone: "neutral", title: "No network announces this address", text: "It is not in use on the internet right now." } });

  // An address can be in several announced blocks. Traffic follows the smallest.
  const [asns, prefix, country, registry, date] = records.map(({ value }) => split(value)).sort((a, b) => Number(b[1].split("/")[1]) - Number(a[1].split("/")[1]))[0];
  const numbers = asns.split(/\s+/).map((asn) => `AS${asn}`);
  const networks = await Promise.all(numbers.slice(0, 5).map(async (asn) => ({ asn, ...(await describeNetwork(asn, fetcher).catch(() => null)) })));
  const [main] = networks;
  return makeReport(ip, {
    notice: { tone: "accent", title: `${main.name ?? "Name not available"} (${main.asn})`, text: "This network carries the traffic of the address." },
    rows: [{ label: "Network number", value: main.asn }, { label: "Block", value: prefix }, ...originRows(country, registry, date)],
    remarks: networks.length > 1 ? [`Several networks announce this block: ${networks.map(({ asn, name }) => `${asn}${name ? ` (${name})` : ""}`).join(", ")}. That is often on purpose, but it can also be a mistake or a takeover.`] : [],
    links: [{ label: `All blocks of ${main.asn}`, href: `/tools/asn-lookup#q=${main.asn}` }],
  });
}

const prefixSchema = z.object({ data: z.object({ prefixes: z.array(z.object({ prefix: z.string() })) }) });

async function lookUpAsn(asn: string, fetcher: typeof fetch): Promise<Report> {
  const number = Number(asn.slice(2));
  if ((number >= 64_512 && number <= 65_534) || (number >= 4_200_000_000 && number <= 4_294_967_294))
    return makeReport(asn, { notice: { tone: "neutral", title: "A private number", text: "Anyone may use it inside their own networks, so it does not belong to anyone on the internet." } });

  const [network, prefixes] = await Promise.all([
    describeNetwork(asn, fetcher),
    askService(`https://stat.ripe.net/data/announced-prefixes/data.json?resource=${asn}`, { service: "RIPEstat", timeoutMs: 20_000, maxBytes: 20_000_000 }, fetcher)
      .then(({ body }) => prefixSchema.parse(body).data.prefixes.map(({ prefix }) => prefix), () => null),
  ]);
  if (!network) return makeReport(asn, { notice: { tone: "neutral", title: "This number is not known", text: "It has probably not been given to anyone." } });

  const v4 = prefixes?.filter((prefix) => !prefix.includes(":")) ?? [];
  const v6 = prefixes?.filter((prefix) => prefix.includes(":")) ?? [];
  const list = (title: string, items: string[]) => ({
    title, what: "block", items: items.sort((a, b) => a.localeCompare(b, "en", { numeric: true })).slice(0, MAX_PREFIXES).map((value) => ({ value })),
    about: items.length > MAX_PREFIXES ? `The first ${MAX_PREFIXES} of ${items.length.toLocaleString("en-US")} are shown.` : undefined,
  });
  return makeReport(asn, {
    notice: { tone: "accent", title: network.name, text: prefixes?.length === 0 ? "It announces no addresses right now." : undefined },
    rows: [...originRows(network.country, network.registry, network.date), { label: "Announced blocks", value: prefixes ? `${plural(v4.length, "IPv4 block")}, ${plural(v6.length, "IPv6 block")}` : "not available right now" }],
    lists: [list("IPv4 blocks", v4), list("IPv6 blocks", v6)],
  });
}
