import { plural } from "@/lib/format";
import { findEmails, findIps, findLinks, refang } from "@/lib/indicators";
import { InputError, type TextResult } from "@/lib/text-tool";

/** Unique values with their count, most frequent first. */
function count(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return Array.from(counts, ([value, times]) => ({ value, times })).sort((a, b) => b.times - a.times);
}

export function extract(input: string): TextResult {
  const text = refang(input);
  const data = { links: count(findLinks(text)), ipAddresses: count(findIps(text)), emails: count(findEmails(text)) };
  const kinds = [
    { title: "Links", what: "link", found: data.links },
    { title: "IP addresses", what: "IP address", found: data.ipAddresses },
    { title: "Email addresses", what: "email address", found: data.emails },
  ].filter(({ found }) => found.length > 0);
  if (kinds.length === 0) throw new InputError("No link, IP address or email address was found. Links need to start with http:// or https://.");
  return {
    lists: kinds.map(({ title, what, found }) => ({
      title: `${title} (${found.length.toLocaleString("en-US")})`,
      what,
      items: found.map(({ value, times }) => ({ value, note: plural(times, "time") })),
    })),
    data,
  };
}
