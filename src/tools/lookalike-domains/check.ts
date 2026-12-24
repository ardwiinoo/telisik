import { plural } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";
import { askDns, dnsError, queryDns } from "@/tools/dns-lookup/doh";
import { registeredPart } from "@/tools/whois/rdap";
import { decodeNames } from "@/tools/lookalike-characters/lookalikes";
import { findImitation } from "./brands";
import { variantsOf } from "./variants";

const AT_ONCE = 25;
const TIMEOUT_MS = 6_000;

async function inParallel<Item, Result>(items: Item[], run: (item: Item) => Promise<Result>): Promise<Result[]> {
  const results: Result[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(AT_ONCE, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await run(items[index]);
      }
    }),
  );
  return results;
}

const serversOf = (records: { value: string }[]) => records.map(({ value }) => value.toLowerCase()).sort().join(" ");

/** Asks DNS which lookalikes of a domain exist. */
export async function findLookalikeDomains(host: string, fetcher: typeof fetch = fetch): Promise<Report> {
  const domain = registeredPart(host);
  const variants = variantsOf(domain);
  const ask = (name: string, type: "NS" | "MX") => queryDns(name, type, AbortSignal.timeout(TIMEOUT_MS), fetcher);
  const [own, answers] = await Promise.all([askDns(domain, "NS", fetcher), inParallel(variants, ({ domain: name }) => ask(name, "NS"))]);

  const failures = answers.flatMap((answer) => ("failure" in answer ? [answer.failure] : []));
  if (failures.length > variants.length / 3) throw dnsError(failures);
  const ownServers = serversOf(own.records);
  const registered = variants.flatMap((variant, index) => {
    const answer = answers[index];
    return "records" in answer && answer.records.length > 0 ? [{ ...variant, isSameOwner: serversOf(answer.records) === ownServers }] : [];
  });
  const mail = await inParallel(registered, ({ domain: name }) => ask(name, "MX"));
  // A single "." means that the name takes no email (RFC 7505).
  const found = registered
    .map((variant, index) => {
      const answer = mail[index];
      return { ...variant, hasMail: "records" in answer && answer.records.some(({ value }) => !/^\d+\s+\.$/.test(value)) };
    })
    .sort((a, b) => Number(a.isSameOwner) - Number(b.isSameOwner) || Number(b.hasMail) - Number(a.hasMail));
  const others = found.filter(({ isSameOwner }) => !isSameOwner);
  const item = ({ domain: name, how, hasMail }: (typeof found)[number]) => {
    const shown = decodeNames(name);
    return { value: name, tag: hasMail ? "can receive email" : undefined, note: shown === name ? how : `${how}, shown as ${shown}` };
  };

  const imitation = findImitation(host);
  const count = `${plural(others.length, "lookalike")} of ${domain} ${others.length === 1 ? "is" : "are"} registered`;
  return makeReport(host, {
    notice: imitation
      ? { tone: "danger", title: `This name resembles ${imitation.name}`, text: `The official address of ${imitation.name} is ${imitation.official}. Unless ${imitation.name} itself mentions ${domain} there, do not enter or pay anything.` }
      : others.length > 0
        ? { tone: "neutral", title: count, text: "Many belong to honest owners with a similar name. Look closer at the ones that copy your site or send email." }
        : { tone: "accent", title: "No registered lookalikes found", text: "None of the names that were checked is in use by someone else." },
    rows: [
      ...(own.records.length === 0 ? [{ label: "Checked domain", value: `${domain} has no name servers` }] : []),
      { label: "Names checked", value: String(variants.length - failures.length) },
      { label: "Registered", value: String(found.length) },
      ...(failures.length > 0 ? [{ label: "Could not be checked", value: String(failures.length) }] : []),
    ],
    lists: [
      { title: "Registered by others", what: "domain", items: others.map(item), about: "A name that can receive email can also be used to send it, for example with false invoices." },
      { title: "Probably the same owner", what: "domain", items: found.filter(({ isSameOwner }) => isSameOwner).map(item), about: `These use the same name servers as ${domain}. Companies often register their own lookalikes.` },
    ],
    links: [
      { label: "See how old a domain is", href: "/tools/domain-age" },
      { label: "Open a suspicious one safely", href: "/tools/url-scanner" },
    ],
  });
}
