import { getDomain } from "tldts";
import { plural } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";
import { safeFetch, SafeFetchError, type Hop } from "@/server/safe-fetch";

const KINDS: Record<number, string> = { 301: "permanent", 302: "temporary", 303: "temporary", 307: "temporary", 308: "permanent" };
type Chain = { from: string; hops: Hop[]; failure: SafeFetchError | null };

/** The four ways to write the address of a home page. */
export function formsOf(address: string): string[] {
  const url = new URL(address);
  const host = url.hostname.replace(/^www\./, "");
  // Subdomains such as shop.example.com rarely have a www form.
  if (url.pathname !== "/" || url.search || getDomain(host, { allowPrivateDomains: true }) !== host) return [];
  return [`http://${host}/`, `http://www.${host}/`, `https://${host}/`, `https://www.${host}/`];
}

export async function followRedirects(asked: string, fetcher: typeof safeFetch = safeFetch): Promise<Report> {
  const follow = async (from: string): Promise<Chain> => {
    try {
      return { from, hops: (await fetcher(from)).hops, failure: null };
    } catch (error) {
      if (error instanceof SafeFetchError) return { from, hops: error.hops, failure: error };
      throw error;
    }
  };
  const [main, ...others] = await Promise.all([asked, ...formsOf(asked).filter((form) => form !== asked)].map(follow));
  if (main.failure && main.hops.length === 0) throw main.failure;

  const last = main.hops.at(-1)!;
  const steps = main.hops.length - 1;
  const isLoop = main.failure?.code === "too_many_redirects";
  const remarks: string[] = [];
  if (steps > 2 && !isLoop) remarks.push(`There are ${steps} redirects in a row. Each one makes visitors wait, so link straight to the last address.`);
  const temporary = main.hops.find(({ url, status }, index) => index < steps && [302, 307].includes(status) && url.startsWith("http:") && main.hops[index + 1].url.startsWith("https:"));
  if (temporary) remarks.push(`The step to HTTPS is temporary (${temporary.status}). Use 301 or 308, so that browsers and search engines remember it.`);
  if (main.hops.some(({ url }, index) => index > 0 && url.startsWith("http:") && main.hops[index - 1].url.startsWith("https:")))
    remarks.push("One step goes from HTTPS back to HTTP, so others on the network can see and change it.");

  const ends = others.filter(({ failure }) => !failure).map(({ hops }) => hops.at(-1)!.url);
  const isSplit = !main.failure && ends.some((end) => end !== last.url);
  if (isSplit) remarks.push("Not every form of this address ends at the same page. Search engines can take them for separate sites, so redirect all of them to one.");
  for (const { from, failure } of others) if (failure) remarks.push(`${from} does not open. Visitors who type it see an error: ${failure.message}`);

  const items: { value: string; tag: string; note?: string }[] = main.hops.map(({ url, status }, index) => ({
    value: url,
    tag: `${status}${index < steps || isLoop ? ` ${KINDS[status] ?? ""}`.trimEnd() : ""}`,
  }));
  if (main.failure && !isLoop) items.push({ value: main.failure.url, tag: "not opened", note: main.failure.message });
  return makeReport(asked, {
    notice: isLoop
      ? { tone: "danger", title: "The redirects never end", text: `Telisik stopped after ${steps}. Browsers show an error. Often two rules send visitors back and forth.` }
      : main.failure
        ? { tone: "danger", title: "The last step fails", text: main.failure.message }
        : steps === 0
          ? { tone: last.status >= 400 ? "danger" : "accent", title: "No redirect", text: last.status >= 400 ? `The address answers with an error (${last.status}).` : "The address opens directly." }
          : { tone: last.status >= 400 ? "danger" : "accent", title: `${plural(steps, "redirect")}, to ${last.url}`, text: last.status >= 400 ? `That page answers with an error (${last.status}).` : undefined },
    lists: [
      { title: "Steps", what: "address", items },
      {
        title: "Other forms of this address", what: "address",
        items: others.map(({ from, hops, failure }) => ({
          value: from,
          tag: failure ? "fails" : plural(hops.length - 1, "redirect"),
          note: failure ? undefined : `Ends at ${hops.at(-1)!.url}`,
        })),
      },
    ],
    remarks,
  });
}
