import { parseDomain } from "@/lib/domain";
import type { Policy } from "@/tools/email-auth-checker/types";

export type DmarcForm = {
  domain: string;
  policy: Policy;
  /** Receivers apply one level less, and still send reports. */
  isTest: boolean;
  /** "same" leaves the tag out. */
  subdomains: Policy | "same";
  reports: string;
  strictDkim: boolean;
  strictSpf: boolean;
};
export type DmarcRecord = { name: string; record: string; wrongAddresses: string[]; remarks: string[]; /** Records that other domains must publish to receive the reports. */ permissions: { name: string; value: string }[] };

/** The domain of an email address, or null. Characters with a meaning in the record are refused. */
function domainOfAddress(address: string): string | null {
  const [, name, host] = /^([a-z0-9.!#$%&'*+/=?^_`{|}~-]+)@([^@]+)$/i.exec(address) ?? [];
  return name && !/[!]/.test(name) ? parseDomain(host) : null;
}

export function buildDmarc(form: DmarcForm): DmarcRecord {
  const domain = parseDomain(form.domain);
  const wrongAddresses: string[] = [];
  const reports = [...new Set(form.reports.split(/[\s,;]+/).map((text) => text.replace(/^mailto:/i, "")).filter(Boolean))]
    .flatMap((address) => {
      const host = domainOfAddress(address);
      return host ? [{ address, host }] : (wrongAddresses.push(address), []);
    });

  const isTest = form.isTest && form.policy !== "none";
  const record = [
    "v=DMARC1", `p=${form.policy}`,
    ...(form.subdomains !== "same" && form.subdomains !== form.policy ? [`sp=${form.subdomains}`] : []),
    ...(isTest ? ["t=y"] : []),
    ...(form.strictDkim ? ["adkim=s"] : []), ...(form.strictSpf ? ["aspf=s"] : []),
    // A percent sign, comma, semicolon or exclamation mark would end the address early.
    ...(reports.length ? [`rua=${reports.map(({ address }) => `mailto:${address.replace(/%/g, "%25")}`).join(",")}`] : []),
  ].join("; ");

  const remarks: string[] = [];
  if (form.policy === "none") remarks.push("The policy none changes nothing for forged mail. Use it for a few weeks to read the reports, then move to quarantine and reject.");
  if (isTest) remarks.push(`In test mode, receivers treat ${form.policy} as ${form.policy === "reject" ? "quarantine" : "none"}. Older receivers do not know this setting and apply ${form.policy} at once.`);
  if (reports.length === 0) remarks.push("Without an address for reports you do not see which mail fails, including your own.");
  if (form.strictDkim || form.strictSpf) remarks.push("Strict matching also fails mail that a service sends in the name of a subdomain. Check the reports first.");

  // Without this, anyone could have reports sent to a stranger (RFC 9990).
  const others = [...new Set(reports.map(({ host }) => host))].filter((host) => domain && host !== domain && !host.endsWith(`.${domain}`) && !domain.endsWith(`.${host}`));
  return { name: `_dmarc${domain ? `.${domain}` : ""}`, record, wrongAddresses, remarks, permissions: others.map((host) => ({ name: `${domain}._report._dmarc.${host}`, value: "v=DMARC1;" })) };
}
