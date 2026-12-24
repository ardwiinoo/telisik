import { parseDomain } from "@/lib/domain";
import { formatDate, plural } from "@/lib/format";
import { InputError, type TextResult } from "@/lib/text-tool";
import list from "./domains.json";

export const LIST_DATE = formatDate(list.date);
let known: Set<string> | undefined;

/** The listed domain that this name belongs to, or null. */
export function findListed(domain: string): string | null {
  known ??= new Set(list.domains.split(" "));
  const labels = domain.split(".");
  // Services hand out addresses at subdomains too.
  for (let i = 0; i < labels.length - 1; i++) {
    const name = labels.slice(i).join(".");
    if (known.has(name)) return name;
  }
  return null;
}

/** The domain of an email address, or of a plain domain name. */
const domainOf = (text: string) => parseDomain(text.slice(text.lastIndexOf("@") + 1).replace(/[>.]+$/, ""));

export function checkAddresses(input: string): TextResult {
  const entries = input.split(/[\s,;]+/).filter(Boolean);
  if (entries.length === 0) return {};
  const checked = entries.map((entry) => {
    const domain = domainOf(entry);
    if (!domain) throw new InputError(`${entry} is not an email address or domain. Write it like budi@example.com, one per line.`);
    return { entry, domain, listed: findListed(domain) };
  });
  const disposable = checked.filter(({ listed }) => listed);
  const isOne = checked.length === 1;
  const notice: TextResult["notice"] = disposable.length > 0
    ? { tone: "danger", title: isOne ? "Disposable address" : `${disposable.length} of ${checked.length} are disposable`, text: isOne ? `${disposable[0].listed} belongs to a service that gives out temporary addresses. Messages there are often public or deleted after a short time.` : undefined }
    : { tone: "neutral", title: isOne ? "Not in the list" : `None of the ${plural(checked.length, "address", "addresses")} is in the list`, text: "That does not prove that the address is permanent. New services appear every day." };
  return { notice, ...(!isOne && { lists: [{ title: "Results", what: "address", items: checked.map(({ entry, listed }) => ({ value: entry, note: listed ? "disposable" : "not in the list" })) }] }) };
}
