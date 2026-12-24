import { Resolver } from "node:dns/promises";
import { PUBLIC_WEB, safeFetch, type Policy } from "@/server/safe-fetch";
import type { Status } from "./types";

/** How to tell from a site's answer whether an account exists. From the WhatsMyName project, see sites.json. */
export type Site = {
  name: string;
  category: string;
  /** Address to ask, with {account} in place of the username. */
  check: string;
  /** Address for people, when it differs from the one to ask. */
  page?: string;
  found: { status: number; text: string };
  missing: { status: number; text: string };
  /** An account that exists, for checking that the site still works the same way. */
  known: string;
  /** Usernames on this site cannot contain a dot. */
  noDots?: true;
};

const TIMEOUT_MS = 8_000;
/** Enough for the part of a page that names the account. */
const MAX_BYTES = 1_000_000;

/**
 * The usual lookup of Node.js runs four at a time, so hundreds of sites would wait for each other
 * until they time out. This one has no such limit. The addresses are checked in the same way.
 */
const resolver = new Resolver({ timeout: 2_000, tries: 2 });
resolver.setServers(["1.1.1.1", "8.8.8.8"]);
const POLICY: Policy = {
  ...PUBLIC_WEB,
  resolve: (host) =>
    resolver.resolve4(host).then(
      (addresses) => addresses.map((address) => ({ address, family: 4 })),
      () => PUBLIC_WEB.resolve(host),
    ),
};

export const pageOf = (site: Site, username: string) => (site.page ?? site.check).replaceAll("{account}", username);

/** False when this site cannot have an account with this name, or its address would become another site's. */
export function canAsk(site: Site, username: string): boolean {
  if (site.noDots && username.includes(".")) return false;
  const isInHost = /^https?:\/\/[^/]*\{account\}/.test(site.check);
  return !isInHost || /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(username);
}

/** Only a clear sign counts. A login wall, a robot check or a redesigned page gives "unknown". */
export function readAnswer({ found, missing }: Site, status: number, body: string): Status {
  // Some pages carry the sign for "missing" in their code even when the account exists.
  if (status === found.status && body.includes(found.text)) return "found";
  if (status === missing.status && body.includes(missing.text)) return "missing";
  return (status === 404 || status === 410) && found.status !== status ? "missing" : "unknown";
}

/** Never throws: a site that does not answer must not stop the others. */
export async function askSite(site: Site, username: string, signal?: AbortSignal, fetcher = safeFetch): Promise<Status> {
  if (!canAsk(site, username)) return "unknown";
  try {
    const { status, body } = await fetcher(site.check.replaceAll("{account}", username), {
      maxBytes: MAX_BYTES, timeoutMs: TIMEOUT_MS, followRedirects: false, signal,
    }, POLICY);
    return readAnswer(site, status, body.toString("utf8"));
  } catch {
    return "unknown";
  }
}

/** Runs a job for every item, a limited number at a time. */
export async function eachAtOnce<Item>(items: readonly Item[], limit: number, job: (item: Item) => Promise<void>, signal?: AbortSignal) {
  const queue = items.values();
  await Promise.all(Array.from({ length: limit }, async () => {
    for (const item of queue) {
      signal?.throwIfAborted();
      await job(item);
    }
  }));
}
