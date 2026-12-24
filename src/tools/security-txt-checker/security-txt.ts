import { formatDate, plural } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";
import { safeFetch, SafeFetchError } from "@/server/safe-fetch";

const MAX_BYTES = 100_000;
const DAY_MS = 86_400_000;
const NAMES: Record<string, { name: string; what: string }> = {
  contact: { name: "Contact", what: "Where to report a security problem." },
  expires: { name: "Expires", what: "Until when this file may be used." },
  encryption: { name: "Encryption", what: "Key for encrypted reports." },
  acknowledgments: { name: "Acknowledgments", what: "Page that thanks people who reported something." },
  "preferred-languages": { name: "Preferred-Languages", what: "Languages the team reads." },
  canonical: { name: "Canonical", what: "Addresses where this file belongs." },
  policy: { name: "Policy", what: "Rules for testing and reporting." },
  hiring: { name: "Hiring", what: "Open jobs in security." },
  csaf: { name: "CSAF", what: "Machine-readable security advisories." },
};

export function parseSecurityTxt(text: string): { fields: { key: string; value: string }[]; signed: boolean } {
  const signed = text.trimStart().startsWith("-----BEGIN PGP SIGNED MESSAGE-----");
  const body = text.split("-----BEGIN PGP SIGNATURE-----")[0];
  const fields = body.split(/\r\n?|\n/).flatMap((line) => {
    const match = /^([a-z][a-z-]*):[ \t]*(\S.*)$/i.exec(line.trim());
    // "Hash: SHA256" belongs to the signature.
    return match && !(signed && match[1].toLowerCase() === "hash") ? [{ key: match[1].toLowerCase(), value: match[2].trim() }] : [];
  });
  return { fields, signed };
}

export async function checkSecurityTxt(domain: string, fetcher: typeof safeFetch = safeFetch, now = Date.now()): Promise<Report> {
  const load = async (path: string) => {
    const answer = await fetcher(`https://${domain}${path}`, { maxBytes: MAX_BYTES });
    const parsed = parseSecurityTxt(answer.body.toString("utf8"));
    // Many sites answer every address with a web page.
    const isFile = answer.status < 400 && parsed.fields.some(({ key }) => key in NAMES);
    return isFile ? { ...answer, ...parsed } : null;
  };
  const usual = await load("/.well-known/security.txt");
  const file = usual ?? (await load("/security.txt").catch((error) => {
    if (error instanceof SafeFetchError) return null;
    throw error;
  }));
  if (!file)
    return makeReport(domain, {
      notice: { tone: "neutral", title: "No security.txt", text: "People who find a security problem cannot see where to report it. The file takes a minute to make." },
      remarks: [`Put a text file at https://${domain}/.well-known/security.txt with a line Contact: mailto:security@${domain.replace(/^www\./, "")} and a line Expires: with a date within a year.`],
      links: [{ label: "Make one at securitytxt.org", href: "https://securitytxt.org/" }],
    });

  const all = (key: string) => file.fields.filter((field) => field.key === key).map(({ value }) => value);
  const [contacts, expires, languages, canonical] = ["contact", "expires", "preferred-languages", "canonical"].map(all);
  const end = Date.parse(expires[0] ?? "");
  const problems: string[] = [];
  if (contacts.length === 0) problems.push("Contact is missing. It is the reason for the file.");
  for (const contact of contacts) if (!/^(https:\/\/|mailto:|tel:)/i.test(contact)) problems.push(`The contact ${contact} has to start with https://, mailto: or tel:.`);
  if (expires.length === 0) problems.push("Expires is missing. The standard requires it, so that nobody uses an old file.");
  else if (expires.length > 1) problems.push("Expires is there more than once.");
  else if (Number.isNaN(end)) problems.push("The date in Expires cannot be read. Write it like 2027-06-30T00:00:00Z.");
  if (languages.length > 1) problems.push("Preferred-Languages is there more than once. List all languages in one line.");
  if (canonical.length > 0 && !canonical.includes(file.url)) problems.push(`Canonical does not name ${file.url}, so the file may have been copied from elsewhere.`);
  if (!usual) problems.push("The file is only at the old address /security.txt. It belongs in /.well-known/.");
  if (!String(file.headers["content-type"] ?? "").toLowerCase().startsWith("text/plain")) problems.push("The file should be sent as text/plain.");
  const isExpired = end < now;
  const advice = [...problems];
  if (end - now > 366 * DAY_MS) advice.push("The date in Expires is more than a year away. A year or less is recommended.");
  if (!isExpired && end - now < 30 * DAY_MS) advice.push(`The file expires in ${plural(Math.ceil((end - now) / DAY_MS), "day")}. Renew it soon.`);

  return makeReport(domain, {
    notice: isExpired
      ? { tone: "danger", title: `The file expired on ${formatDate(new Date(end).toISOString())}`, text: "It must not be used any more, because the contact may be out of date." }
      : problems.length > 0
        ? { tone: "neutral", title: `There is a security.txt, with ${plural(problems.length, "mistake")}` }
        : { tone: "accent", title: "The security.txt is in order", text: "Its author can be reached through the contact below." },
    rows: [{ label: "Found at", value: file.url }, { label: "Signed", value: file.signed ? "yes, the signature was not checked" : "no" }],
    remarks: advice,
    lists: [{ title: "Fields", what: "field", items: file.fields.slice(0, 50).map(({ key, value }) => ({ value, tag: NAMES[key]?.name ?? key, note: NAMES[key]?.what })) }],
  });
}
