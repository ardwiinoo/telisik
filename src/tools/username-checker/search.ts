import { askSite, eachAtOnce, pageOf, type Site } from "./check";
import type { Line, Status } from "./types";

const SITES_AT_ONCE = 20;
/** Sites that have not answered by then count as unknown. */
const TIMEOUT_MS = 90_000;

/** Names of sites by status. The rest have no account. Does not hold the username. */
export type Outcome = { found: string[]; unknown: string[] };
type Ask = (site: Site, username: string, signal: AbortSignal) => Promise<Status>;

const lineOf = (site: Site, username: string, status: Status): Line =>
  status === "missing" ? { status } : { status, name: site.name, category: site.category, url: pageOf(site, username) };

/** Asks every site and reports each answer at once. Throws when the visitor leaves. */
export async function searchSites(sites: readonly Site[], username: string, send: (line: Line) => void, left: AbortSignal, ask: Ask = askSite): Promise<Outcome> {
  const signal = AbortSignal.any([left, AbortSignal.timeout(TIMEOUT_MS)]);
  const outcome: Outcome = { found: [], unknown: [] };
  await eachAtOnce(sites, SITES_AT_ONCE, async (site) => {
    const status = await ask(site, username, signal);
    // Requests that were cut off are no answers.
    left.throwIfAborted();
    if (status !== "missing") outcome[status].push(site.name);
    send(lineOf(site, username, status));
  }, left);
  return outcome;
}

/** Sends the lines of an earlier search again. */
export function replay(sites: readonly Site[], username: string, { found, unknown }: Outcome, send: (line: Line) => void) {
  for (const site of sites) send(lineOf(site, username, found.includes(site.name) ? "found" : unknown.includes(site.name) ? "unknown" : "missing"));
}
