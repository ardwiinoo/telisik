import { createPublicKey } from "node:crypto";
import { readTags } from "@/lib/tags";
import { ToolError } from "@/lib/tool-error";
import { dnsError, queryDns } from "@/tools/dns-lookup/doh";
import type { DkimKey, DkimResult } from "./types";

const TIMEOUT_MS = 9_000;
/** Names that large mail services use, and common defaults. */
export const COMMON_SELECTORS = [
  "google", "selector1", "selector2", "default", "dkim", "mail", "email", "smtp", "k1", "k2", "k3", "s1", "s2", "key1", "key2", "mx", "zoho", "zmail",
  "protonmail", "protonmail2", "protonmail3", "fm1", "fm2", "fm3", "sig1", "titan1", "hostingermail1", "mandrill", "mailjet", "brevo1", "brevo2", "pm", "20230601",
];
const SELECTOR = /^[a-z0-9](?:[a-z0-9_-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9_-]*[a-z0-9])?)*$/i;

/** Null when the text cannot be a selector. */
export function parseSelector(input: string): string | null {
  const text = input.trim().replace(/\._domainkey\b.*$/i, "").toLowerCase();
  return text === "" || (text.length <= 120 && SELECTOR.test(text)) ? text : null;
}
export const INVALID_SELECTOR = "This is not a selector. It is the value after s= in the DKIM-Signature of an email, such as google or selector1. Leave the field empty to try common ones.";

/** A record without p= is something else, such as a wildcard for the whole domain. */
const isDkim = (record: string) => {
  const tags = readTags(record);
  return tags.has("p") && (tags.get("v") ?? "DKIM1").toUpperCase() === "DKIM1";
};

export function readDkim(selector: string, name: string, record: string): DkimKey {
  const tags = readTags(record);
  const type = (tags.get("k") || "rsa").toLowerCase();
  const key = tags.get("p")!.replace(/\s+/g, "");
  const base = { selector, name, record, remarks: [] as string[] };
  if (key === "") return { ...base, status: "revoked", kind: "Withdrawn", remarks: ["Mail signed with this key no longer passes. This is normal after changing keys."] };

  const remarks: string[] = [];
  if (tags.get("t")?.split(":").some((flag) => flag.trim() === "y")) remarks.push("Test mode is on (t=y), so receivers may treat this mail as if it were not signed.");
  if (type === "ed25519") {
    const isWhole = Buffer.from(key, "base64").length === 32;
    if (isWhole) remarks.push("Not every receiver understands Ed25519, so mail needs an RSA signature as well.");
    return { ...base, status: isWhole ? "good" : "damaged", kind: "Ed25519", remarks: isWhole ? remarks : ["The key has the wrong length."] };
  }
  if (type !== "rsa") return { ...base, status: "damaged", kind: type, remarks: ["Receivers only know the types rsa and ed25519."] };

  const bits = rsaBits(key);
  if (bits === null) return { ...base, status: "damaged", kind: "RSA", remarks: ["The key cannot be read. Part of it may have been lost when it was copied into DNS."] };
  if (bits < 1024) remarks.push("Receivers ignore keys under 1024 bits.");
  else if (bits < 2048) remarks.push("Use 2048 bits. Shorter keys are the easiest to break.");
  return { ...base, status: bits < 2048 ? "weak" : "good", kind: `RSA, ${bits} bits`, remarks };
}

function rsaBits(key: string): number | null {
  // Most records hold the general form of a public key, some the older form for RSA only.
  for (const type of ["spki", "pkcs1"] as const) {
    try {
      const found = createPublicKey({ key: Buffer.from(key, "base64"), format: "der", type });
      if (found.asymmetricKeyType === "rsa") return found.asymmetricKeyDetails?.modulusLength ?? null;
    } catch {}
  }
  return null;
}

export async function checkDkim(domain: string, selector: string, fetcher: typeof fetch = fetch): Promise<DkimResult> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const tried = selector ? [selector] : COMMON_SELECTORS;
  const outcomes = await Promise.all(tried.map((name) => queryDns(`${name}._domainkey.${domain}`, "TXT", signal, fetcher)));
  const failures = outcomes.flatMap((outcome) => ("failure" in outcome ? [outcome.failure] : []));
  if (failures.length === outcomes.length) throw dnsError(failures);
  // A part without answer could be the one with the key.
  if (failures.length > outcomes.length / 3) throw new ToolError(502, "upstream_error", "Too many of the lookups failed for a useful answer. Try again in a moment.");

  const keys = outcomes.flatMap((outcome, index) =>
    "records" in outcome ? outcome.records.filter(({ value }) => isDkim(value)).map(({ value }) => readDkim(tried[index], `${tried[index]}._domainkey.${domain}`, value)) : []);
  const sendsNoMail = !selector && keys.length >= tried.length - failures.length && keys.every(({ status }) => status === "revoked");
  return { domain, selector, checkedAt: new Date().toISOString(), tried, sendsNoMail, keys: sendsNoMail ? keys.slice(0, 1) : keys };
}
