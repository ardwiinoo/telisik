import { plural } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";
import { levelFrom, type Judgement } from "@/lib/verdict";
import { ToolError } from "@/lib/tool-error";
import { queryDns } from "@/tools/dns-lookup/doh";

/** Lists that answer through public DNS services, tested on 2026-12-24. */
export const LISTS: { zone: string; name: string; site: string; about?: string }[] = [
  { zone: "bl.spamcop.net", name: "SpamCop", site: "https://www.spamcop.net/bl.shtml" },
  { zone: "psbl.surriel.com", name: "PSBL", site: "https://psbl.org/" },
  { zone: "bl.mailspike.net", name: "Mailspike", site: "https://www.mailspike.org/" },
  { zone: "truncate.gbudb.net", name: "GBUdb Truncate", site: "http://www.gbudb.com/truncate/" },
  { zone: "bl.blocklist.de", name: "blocklist.de", site: "https://www.blocklist.de/en/" },
  { zone: "dnsbl.dronebl.org", name: "DroneBL", site: "https://dronebl.org/lookup" },
  { zone: "bl.spameatingmonkey.net", name: "Spam Eating Monkey", site: "https://spameatingmonkey.com/" },
  { zone: "all.s5h.net", name: "s5h.net", site: "https://www.usenix.org.uk/content/rbl.html" },
  { zone: "bl.0spam.org", name: "0spam", site: "https://0spam.org/" },
  { zone: "dnsbl-1.uceprotect.net", name: "UCEPROTECT level 1", site: "https://www.uceprotect.net/en/", about: "Entries go away by themselves after 7 days. Do not pay for faster removal." },
];
const TIMEOUT_MS = 8_000;
const TEST_AGE_MS = 600_000;
/** Every list has this address, so that others can see whether it works. */
const TEST_ADDRESS = "127.0.0.2";

type Status = "listed" | "clean" | "unknown";
const nameIn = (ip: string, zone: string) => `${ip.split(".").reverse().join(".")}.${zone}`;

async function ask(ip: string, zone: string, signal: AbortSignal, fetcher: typeof fetch): Promise<Status> {
  const answer = await queryDns(nameIn(ip, zone), "A", signal, fetcher);
  if ("failure" in answer) return "unknown";
  if (answer.records.length === 0) return "clean";
  // 127.255.255.x means that the list refuses to answer us. Anything outside 127 is a list whose domain was sold.
  return answer.records.some(({ value }) => /^127\.(?!255\.255\.)/.test(value)) ? "listed" : "unknown";
}

/** Whether a list still works. Asked rarely, because it hardly ever changes. */
const tested = new Map<string, { works: boolean; at: number }>();
async function works(zone: string, signal: AbortSignal, fetcher: typeof fetch): Promise<boolean> {
  const known = tested.get(zone);
  if (known && Date.now() - known.at < TEST_AGE_MS) return known.works;
  const result = { works: (await ask(TEST_ADDRESS, zone, signal, fetcher)) === "listed", at: Date.now() };
  // A failure can be over in a moment, so only success is kept.
  if (result.works) tested.set(zone, result);
  return result.works;
}
export const forgetTests = () => tested.clear();

export async function checkBlocklists(ip: string, fetcher: typeof fetch = fetch): Promise<Report> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const results = await Promise.all(LISTS.map(async (list) => {
    const [answer, isWorking] = await Promise.all([ask(ip, list.zone, signal, fetcher), works(list.zone, signal, fetcher)]);
    const status: Status = isWorking ? answer : "unknown";
    // Many lists explain an entry in a text record.
    const reason = status === "listed" ? await queryDns(nameIn(ip, list.zone), "TXT", signal, fetcher) : null;
    return { ...list, status, reason: reason && "records" in reason ? reason.records[0]?.value.slice(0, 300) : undefined };
  }));
  const [listed, clean, unknown] = (["listed", "clean", "unknown"] as const).map((status) => results.filter((result) => result.status === status));
  if (unknown.length === results.length) throw new ToolError(502, "upstream_error", "None of the lists answered. Try again in a moment.");

  const query = encodeURIComponent(ip);
  return makeReport(ip, {
    notice: judge(listed, clean, unknown),
    lists: [
      { title: "Listed", what: "list", items: listed.map(({ name, reason, about, site }) => ({ value: name, tag: "listed", note: [reason, about, `More at ${site}`].filter(Boolean).join(" ") })) },
      { title: "Not listed", what: "list", items: clean.map(({ name }) => ({ value: name })) },
      { title: "Could not be checked", what: "list", items: unknown.map(({ name }) => ({ value: name })) },
    ],
    links: [
      { label: "Check Spamhaus, the most used list", href: `https://check.spamhaus.org/results/?query=${query}` },
      { label: "Check Barracuda", href: "https://www.barracudacentral.org/lookups" },
    ],
  });
}

type Named = { name: string }[];
function judge(listed: Named, clean: Named, unknown: Named): Judgement {
  const level = levelFrom({ danger: listed.length > 1, caution: listed.length > 0 || unknown.length > 0 });
  const names = (lists: Named) => lists.map(({ name }) => name).join(", ");
  const unchecked = unknown.length > 0 ? [`${plural(unknown.length, "list")} did not answer: ${names(unknown)}`] : [];
  const total = plural(listed.length + clean.length, "list");
  if (listed.length > 0)
    return {
      level, title: `On ${listed.length} of ${total}`,
      reasons: [`Listed by ${names(listed)}`, "Mail servers that use these lists may refuse email from this address, or put it in spam", ...unchecked],
      advice: "First find out why: often a hacked site, an infected computer or a contact form that sends spam. Then ask for removal, or the address will be listed again.",
    };
  return {
    level, title: `On none of ${total}`,
    reasons: unchecked.length > 0 ? unchecked : ["Every list answered, and none of them has this address"],
    advice: unchecked.length > 0 ? "Check again later for the lists that did not answer." : "Set up SPF, DKIM and DMARC too. This is no guarantee, because mail can also end up in spam without them.",
  };
}
