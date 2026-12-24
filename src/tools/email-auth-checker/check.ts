import { getDomain } from "tldts";
import { readTags } from "@/lib/tags";
import { ToolError } from "@/lib/tool-error";
import { queryDns, type DnsOutcome } from "@/tools/dns-lookup/doh";
import type { Dmarc, EmailAuthResult, Mail, Policy, Spf, SpfAll, Verdict } from "./types";

export type Ask = (name: string, type: "TXT" | "MX") => Promise<DnsOutcome>;

/** Receivers stop after this many DNS lookups (RFC 7208, section 4.6.4). */
const SPF_LOOKUP_LIMIT = 10;
/** We count a little further, to tell how far over the limit a record is. */
const SPF_COUNT_LIMIT = 25;
const TIMEOUT_MS = 9_000;

const isSpf = (record: string) => /^v=spf1(\s|$)/i.test(record);
const isDmarc = (record: string) => /^v\s*=\s*DMARC1\s*(;|$)/i.test(record);
const values = (outcome: DnsOutcome) => ("failure" in outcome ? null : outcome.records.map((record) => record.value.trim()));

type Term = { qualifier: string; name: string; value: string };
export function parseSpf(record: string): Term[] {
  return record.split(/\s+/).slice(1).filter(Boolean).map((term) => {
    const [, qualifier, name, value] = /^([-~?+]?)([a-z][a-z0-9_.-]*)(?:[:=/](.*))?$/i.exec(term) ?? ["", "", term, ""];
    return { qualifier, name: name.toLowerCase(), value: value ?? "" };
  });
}

/** Counts the lookups of a record and everything it includes. Null when a part could not be followed. */
async function countLookups(record: string, ask: Ask): Promise<number | null> {
  let count = 0;
  let complete = true;
  async function visit(text: string, seen: string[]) {
    for (const { name, value } of parseSpf(text)) {
      if (!["include", "redirect", "a", "mx", "ptr", "exists"].includes(name)) continue;
      if (++count > SPF_COUNT_LIMIT) return;
      if (name !== "include" && name !== "redirect") continue;
      const target = value.toLowerCase().replace(/\.$/, "");
      // Names with macros depend on the email being checked. A loop has been counted already.
      if (target.includes("%")) complete = false;
      if (!target || target.includes("%") || seen.includes(target)) continue;
      const found = values(await ask(target, "TXT"));
      if (!found) complete = false;
      const next = found?.find(isSpf);
      if (next) await visit(next, [...seen, target]);
    }
  }
  await visit(record, []);
  // Being over the limit is certain even when a part is missing.
  return complete || count > SPF_LOOKUP_LIMIT ? count : null;
}

/** Follows `redirect=`, which hands the whole decision to another record. */
async function finalAll(record: string, ask: Ask, depth = 0): Promise<SpfAll | null> {
  const terms = parseSpf(record);
  const all = terms.find((term) => term.name === "all");
  if (all) return (all.qualifier || "+") as SpfAll;
  const target = terms.find((term) => term.name === "redirect")?.value;
  if (!target || target.includes("%") || depth >= 5) return null;
  const next = values(await ask(target, "TXT"))?.find(isSpf);
  return next ? finalAll(next, ask, depth + 1) : null;
}

export async function checkSpf(txt: string[] | null, ask: Ask): Promise<Spf> {
  const records = txt?.filter(isSpf) ?? [];
  const base = { records, all: null, lookups: null };
  if (!txt) return { ...base, status: "failed", problems: [] };
  if (records.length === 0)
    return { ...base, status: "missing", problems: ["Receivers cannot tell which servers may send mail for this domain."] };
  if (records.length > 1)
    return { ...base, status: "several", problems: ["Only one SPF record is allowed. With more than one, receivers treat SPF as broken."] };

  const [all, lookups] = await Promise.all([finalAll(records[0], ask), countLookups(records[0], ask)]);
  const problems: string[] = [];
  if (all === "+") problems.push("+all lets any server send mail for this domain. Use ~all or -all.");
  if (all === "?") problems.push("?all says nothing about servers that are not listed. Use ~all or -all.");
  if (all === null) problems.push("The record does not say what to do with servers that are not listed. End it with ~all or -all.");
  if (lookups !== null && lookups > SPF_LOOKUP_LIMIT)
    problems.push(`The record needs ${lookups > SPF_COUNT_LIMIT ? `more than ${SPF_COUNT_LIMIT}` : lookups} DNS lookups. The limit is ${SPF_LOOKUP_LIMIT}, so receivers may ignore it.`);
  return { status: "found", records, all, lookups, problems };
}

export function readDmarc(txt: string[] | null, inheritedFrom?: string): Dmarc {
  const records = txt?.filter(isDmarc) ?? [];
  const base = { records, policy: null, percent: 100, reportsTo: [] };
  if (!txt) return { ...base, status: "failed", problems: [] };
  if (records.length === 0) return { ...base, status: "missing", problems: ["Receivers are not told what to do with forged mail."] };
  if (records.length > 1)
    return { ...base, status: "several", problems: ["Only one DMARC record is allowed. With more than one, receivers ignore them all."] };

  const tags = readTags(records[0]);
  const asked = ((inheritedFrom && tags.get("sp")) || tags.get("p"))?.toLowerCase();
  const written = ["none", "quarantine", "reject"].includes(asked ?? "") ? (asked as Policy) : null;
  // Test mode asks receivers for one level less (RFC 9989, section 4.7).
  const isTest = tags.get("t")?.toLowerCase() === "y" && written !== null && written !== "none";
  const policy = isTest ? (written === "reject" ? "quarantine" : "none") : written;
  const percent = /^\d{1,3}$/.test(tags.get("pct") ?? "") ? Math.min(100, Number(tags.get("pct"))) : 100;
  const reportsTo = (tags.get("rua") ?? "").split(",").map((uri) => uri.trim().replace(/^mailto:/i, "")).filter(Boolean);

  const problems: string[] = [];
  if (!policy) problems.push("The record has no valid policy (p=), so receivers do nothing with forged mail.");
  if (isTest) problems.push(`Test mode is on (t=y), so receivers apply ${policy} instead of ${written}.`);
  if (written === "none") problems.push("The policy is none, which only watches. Move to quarantine and then reject once your own mail passes.");
  if (policy && policy !== "none" && percent < 100) problems.push(`The policy covers only ${percent}% of forged mail.`);
  if (reportsTo.length === 0) problems.push("No address for reports (rua=), so the owner does not see who sends mail in this name.");
  return { status: "found", records, ...(inheritedFrom && { inheritedFrom }), policy, percent, reportsTo, problems };
}

export function judge({ status, policy, percent }: Dmarc): Verdict {
  if (status === "failed") return "unknown";
  if (status !== "found" || !policy || policy === "none" || percent === 0) return "open";
  if (percent < 100) return "partly";
  return policy === "reject" ? "rejected" : "marked";
}

function readMail(outcome: DnsOutcome): Mail {
  const servers = values(outcome);
  if (!servers) return { status: "failed", servers: [] };
  if (servers.length === 0) return { status: "missing", servers: [] };
  // A single "0 ." means that the domain takes no mail at all (RFC 7505).
  if (servers.length === 1 && /^\d+\s+\.$/.test(servers[0])) return { status: "refuses", servers: [] };
  const priority = (server: string) => Number.parseInt(server, 10);
  return { status: "found", servers: servers.sort((a, b) => priority(a) - priority(b)) };
}

/** The DMARC record of a name, or the one it inherits from its registered domain. */
export async function findDmarc(domain: string, ask: Ask): Promise<Dmarc> {
  const parent = getDomain(domain);
  const [own, parents] = await Promise.all([ask(`_dmarc.${domain}`, "TXT"), parent && parent !== domain ? ask(`_dmarc.${parent}`, "TXT") : null]);
  const dmarc = readDmarc(values(own));
  return dmarc.status === "missing" && parents ? readDmarc(values(parents), parent!) : dmarc;
}

export async function checkEmailAuth(domain: string, ask: Ask = askCloudflare()): Promise<EmailAuthResult> {
  const [txt, mx, dmarc] = await Promise.all([ask(domain, "TXT"), ask(domain, "MX"), findDmarc(domain, ask)]);
  const checkedAt = new Date().toISOString();
  if ([txt, mx].some((outcome) => "missing" in outcome && outcome.missing)) return { status: "not_found", domain, checkedAt };
  if ("failure" in txt && "failure" in mx && dmarc.status === "failed")
    throw new ToolError(502, "upstream_error", "The DNS service is having problems. Try again in a moment.");

  const spf = await checkSpf(values(txt), ask);
  return { status: "checked", domain, checkedAt, verdict: judge(dmarc), spf, dmarc, mail: readMail(mx) };
}

export function askCloudflare(fetcher: typeof fetch = fetch): Ask {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  return (name, type) => queryDns(name, type, signal, fetcher);
}
