import type { DetailedPeerCertificate } from "node:tls";
import { formatTime, plural } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";
import type { Judgement } from "@/lib/verdict";
import { ToolError } from "@/lib/tool-error";
import { readTls, type TlsAnswer } from "@/server/safe-tls";

const DAY_MS = 86_400_000;
const SOON_DAYS = 14;
const MAX_NAMES = 100;

const PROBLEMS: Record<string, [title: string, text: string]> = {
  CERT_HAS_EXPIRED: ["The certificate has expired", "Browsers show a warning instead of the site. Renew the certificate, and check why it was not renewed automatically."],
  CERT_NOT_YET_VALID: ["The certificate is not valid yet", "Its start date is in the future. Browsers show a warning until then."],
  ERR_TLS_CERT_ALTNAME_INVALID: ["The certificate is for another name", "It does not cover this domain, so browsers show a warning. The names it does cover are listed below."],
  DEPTH_ZERO_SELF_SIGNED_CERT: ["The certificate is self-signed", "The site vouches for itself, so nobody else confirms who runs it. Browsers show a warning."],
  SELF_SIGNED_CERT_IN_CHAIN: ["The issuer is not trusted", "The certificate comes from a private issuer that browsers do not know. That is normal inside a company, not on a public site."],
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: ["The chain is incomplete", "The server does not send the intermediate certificate. Some browsers find it by themselves, but apps and phones often fail. Install the full chain."],
  UNABLE_TO_GET_ISSUER_CERT_LOCALLY: ["The issuer is not known", "The chain does not lead to an issuer that browsers trust. An intermediate certificate may be missing."],
  CERT_REVOKED: ["The certificate was revoked", "Its issuer withdrew it, so it must not be trusted."],
};

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const nameOf = ({ CN, O }: { CN?: string | string[]; O?: string | string[] }) => [first(CN), first(O)].filter(Boolean).join(", ") || "no name";

/** Every certificate from the one of the site up to the root. The root points to itself. */
export function chainOf(certificate: DetailedPeerCertificate): DetailedPeerCertificate[] {
  const chain: DetailedPeerCertificate[] = [];
  for (let next: DetailedPeerCertificate | undefined = certificate; next?.fingerprint256 && !chain.some((seen) => seen.fingerprint256 === next!.fingerprint256); next = next.issuerCertificate) chain.push(next);
  return chain;
}

/** Tries again when a connection drops, which happens now and then on a working site. */
async function readPatiently(domain: string, read: (domain: string) => Promise<TlsAnswer>): Promise<TlsAnswer> {
  try {
    return await read(domain).catch((error) => {
      if (error instanceof ToolError && error.code === "site_unreachable") return read(domain);
      throw error;
    });
  } catch (error) {
    if (error instanceof ToolError && error.code === "tls_failed")
      throw new ToolError(502, "tls_failed", "The site offers no encryption that current browsers accept, so its certificate could not be read. Its TLS version is probably too old.");
    throw error;
  }
}

export async function checkCertificate(domain: string, read: (domain: string) => Promise<TlsAnswer> = readTls, now = Date.now()): Promise<Report> {
  const { certificate, problem, protocol, cipher, speaks } = await readPatiently(domain, read);
  const { subject, issuer, valid_from, valid_to, subjectaltname = "", bits, asn1Curve, serialNumber, fingerprint256 } = certificate;
  const names = [...subjectaltname.matchAll(/(?:DNS|IP Address):([^,\s]+)/g)].map(([, name]) => name);
  const [start, end] = [Date.parse(valid_from), Date.parse(valid_to)];
  const daysLeft = Math.floor((end - now) / DAY_MS);
  const chain = chainOf(certificate);

  const remarks: string[] = [];
  // Only one problem is reported by the connection, so the dates are looked at as well.
  if (problem && problem !== "CERT_HAS_EXPIRED" && end < now) remarks.push("The certificate has also expired.");
  if (!asn1Curve && bits && bits < 2_048) remarks.push(`The key has only ${bits} bits. Use at least 2,048.`);
  if (protocol !== "TLSv1.3") remarks.push(`The connection uses ${protocol.replace("v", " ")}. TLS 1.3 is faster and safer, and can be turned on beside it.`);
  if (!speaks || speaks === "http/1.1") remarks.push("The server does not offer HTTP/2, which loads pages with many files faster.");

  return makeReport(domain, {
    notice: judge(problem, daysLeft),
    rows: [
      { label: "Issued to", value: nameOf(subject) },
      { label: "Issued by", value: nameOf(issuer) },
      { label: "Valid from", value: formatTime(new Date(start).toISOString()) },
      { label: "Valid until", value: formatTime(new Date(end).toISOString()) },
      { label: "Key", value: asn1Curve ? `ECDSA ${asn1Curve}` : bits ? `RSA, ${bits} bits` : "unknown" },
      { label: "Connection", value: `${protocol.replace("v", " ")}, ${cipher}` },
      { label: "Serial number", value: serialNumber },
      { label: "SHA-256 fingerprint", value: fingerprint256 },
    ],
    remarks,
    lists: [
      {
        title: "Names it covers", what: "name", items: names.slice(0, MAX_NAMES).map((value) => ({ value })),
        about: names.length > MAX_NAMES ? `The first ${MAX_NAMES} of ${names.length} are shown.` : undefined,
      },
      { title: "Chain", what: "certificate", items: chain.map((item, index) => ({ value: nameOf(item.subject), tag: index === 0 ? "the site" : item.fingerprint256 === item.issuerCertificate?.fingerprint256 ? "root" : "intermediate" })) },
    ],
    links: [{ label: "See older certificates of this domain", href: `https://crt.sh/?q=${encodeURIComponent(domain)}` }],
  });
}

function judge(problem: string | null, daysLeft: number): Judgement {
  if (problem) {
    const [title, text] = PROBLEMS[problem] ?? ["The certificate is not trusted", `Browsers will probably show a warning. The reason given is ${problem}.`];
    return { level: "danger", title, reasons: [text], advice: "As a visitor, do not enter anything there. As the owner, fix it now." };
  }
  if (daysLeft < SOON_DAYS)
    return { level: "caution", title: daysLeft < 1 ? "Valid, but expires today" : `Valid, but expires in ${plural(daysLeft, "day")}`, reasons: ["Most sites renew earlier"], advice: "If it is your site, check that the automatic renewal works." };
  return { level: "safe", title: `Valid for another ${plural(daysLeft, "day")}`, reasons: ["The connection is encrypted and belongs to this domain"], advice: "Still check who runs the site. This is no guarantee, because dishonest sites have valid certificates too." };
}
