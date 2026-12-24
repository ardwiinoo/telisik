import { X509Certificate } from "node:crypto";
import { getDomain } from "tldts";
import { readTags } from "@/lib/tags";
import { ToolError } from "@/lib/tool-error";
import { safeFetch } from "@/server/safe-fetch";
import { askCloudflare, findDmarc, type Ask } from "@/tools/email-auth-checker/check";
import type { Dmarc } from "@/tools/email-auth-checker/types";
import type { BimiResult, Finding } from "./types";

/** Mail apps advise 32 KB. More is read, to tell a large logo from a broken one. */
const LOGO_ADVICE = 32_768;
const MAX_FILE = 500_000;
const TIMEOUT_MS = 8_000;

const isBimi = (record: string) => /^v\s*=\s*BIMI1\s*(;|$)/.test(record.trim());

async function findRecord(domain: string, ask: Ask): Promise<{ record: string; inheritedFrom?: string } | null> {
  const parent = getDomain(domain);
  for (const name of parent && parent !== domain ? [domain, parent] : [domain]) {
    const outcome = await ask(`default._bimi.${name}`, "TXT");
    if ("failure" in outcome) throw new ToolError(502, "upstream_error", "The DNS of this domain could not be read. Try again in a moment.");
    const record = outcome.records.map(({ value }) => value).find(isBimi);
    if (record) return { record, ...(name !== domain && { inheritedFrom: name }) };
  }
  return null;
}

/** What the DMARC policy has to be before a logo may be shown. */
export function checkPolicy(dmarc: Dmarc): Finding[] {
  const blocked = (text: string) => [{ text, blocks: true }];
  if (dmarc.status === "failed") return [{ text: "The DMARC record could not be fetched, so the policy was not checked.", blocks: false }];
  if (dmarc.status !== "found") return blocked("There is no valid DMARC record. BIMI needs one with the policy quarantine or reject.");
  if (!dmarc.policy || dmarc.policy === "none") return blocked("The DMARC policy is none. Mail apps show the logo only when it is quarantine or reject.");
  if (readTags(dmarc.records[0]).get("sp")?.toLowerCase() === "none") return blocked("The DMARC policy for subdomains is none (sp=none), which turns the logo off for the whole domain.");
  if (dmarc.policy === "quarantine" && dmarc.percent < 100) return blocked(`The DMARC policy covers only ${dmarc.percent}% of mail. BIMI needs all of it.`);
  return [];
}

export function checkLogo(body: string, size: number): Finding[] {
  if (!/<svg[\s>]/i.test(body)) return [{ text: "The logo is not an SVG file.", blocks: true }];
  const findings: Finding[] = [];
  if (!/\bbaseProfile\s*=\s*["']tiny-ps["']/i.test(body)) findings.push({ text: "The logo is not in the format SVG Tiny PS (baseProfile=\"tiny-ps\"), which BIMI requires.", blocks: true });
  if (/<script[\s>]/i.test(body)) findings.push({ text: "The logo contains a script, which is not allowed.", blocks: true });
  if (!/<title[\s>]/i.test(body)) findings.push({ text: "The logo has no title, which SVG Tiny PS requires.", blocks: false });
  if (size > LOGO_ADVICE) findings.push({ text: `The logo is ${Math.round(size / 1024)} KB. Keep it under 32 KB.`, blocks: false });
  return findings;
}

/** The first certificate in the file is the one for the logo. The others vouch for it. */
export function checkCertificate(pem: string, domain: string, now = Date.now()): { issuer: string | null; validTo: string | null; findings: Finding[] } {
  let certificate: X509Certificate;
  try {
    certificate = new X509Certificate(pem);
  } catch {
    return { issuer: null, validTo: null, findings: [{ text: "The certificate file cannot be read.", blocks: true }] };
  }
  const validTo = new Date(certificate.validTo);
  const names = (certificate.subjectAltName ?? "").toLowerCase().split(/,\s*/).map((name) => name.replace(/^dns:/, ""));
  const findings: Finding[] = [];
  if (validTo.getTime() < now) findings.push({ text: "The certificate has expired.", blocks: true });
  if (!names.some((name) => domain === name || domain.endsWith(`.${name}`) || name.endsWith(`_bimi.${domain}`))) findings.push({ text: `The certificate is not for ${domain}.`, blocks: true });
  return { issuer: /^O=(.+)$/m.exec(certificate.issuer)?.[1].replace(/\\(.)/g, "$1") ?? null, validTo: validTo.toISOString(), findings };
}

export async function checkBimi(domain: string, ask: Ask = askCloudflare(), fetcher = safeFetch): Promise<BimiResult> {
  const [found, dmarc] = await Promise.all([findRecord(domain, ask), findDmarc(domain, ask)]);
  const base = { domain, checkedAt: new Date().toISOString() };
  if (!found) return { ...base, status: "missing" };
  const tags = readTags(found.record);
  const [logoUrl, certificateUrl] = [tags.get("l") ?? "", tags.get("a") ?? ""];
  if (!logoUrl && !certificateUrl) return { ...base, status: "declined", record: found.record };

  const findings = checkPolicy(dmarc);
  const read = async (url: string, what: string) => {
    if (!/^https:\/\//i.test(url)) return void findings.push({ text: `The address of the ${what} does not start with https.`, blocks: true });
    try {
      const { status, body, truncated } = await fetcher(url, { maxBytes: MAX_FILE, timeoutMs: TIMEOUT_MS });
      if (status !== 200) return void findings.push({ text: `The ${what} cannot be downloaded. Its site answered with status ${status}.`, blocks: true });
      if (truncated) return void findings.push({ text: `The ${what} is larger than ${MAX_FILE / 1000} KB.`, blocks: true });
      return body;
    } catch {
      // This may be a problem between Telisik and that site only.
      findings.push({ text: `The ${what} could not be downloaded, so it was not checked.`, blocks: false });
    }
  };
  const [logo, pem] = await Promise.all([logoUrl ? read(logoUrl, "logo") : undefined, certificateUrl ? read(certificateUrl, "certificate") : undefined]);
  if (!logoUrl) findings.push({ text: "The record has no logo address (l=).", blocks: true });
  // Compressed SVG (svgz) starts with these bytes and cannot be judged as text.
  if (logo && !(logo[0] === 0x1f && logo[1] === 0x8b)) findings.push(...checkLogo(logo.toString("utf8"), logo.length));
  const certificate = pem && checkCertificate(pem.toString("utf8"), found.inheritedFrom ?? domain);
  if (certificate) findings.push(...certificate.findings);
  if (!certificateUrl) findings.push({ text: "There is no certificate (a=). Some mail apps, such as Gmail and Apple Mail, only show logos with one.", blocks: false });
  return {
    ...base, status: "found", ...found, logoUrl: logoUrl || null, policy: dmarc.policy, findings,
    certificate: certificateUrl ? { url: certificateUrl, issuer: (certificate && certificate.issuer) || null, validTo: (certificate && certificate.validTo) || null } : null,
  };
}
