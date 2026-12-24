"use client";

import { ExternalLink, Footnote, Notice, ResultSection, RowList, ValueList } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { INVALID_DOMAIN, parseDomain } from "@/lib/domain";
import { formatDate } from "@/lib/format";
import { ageInDays, ageText, NEW_DOMAIN_DAYS, type Registration, type WhoisResult } from "./types";

export function Whois() {
  return (
    <ServerTool<WhoisResult>
      slug="whois"
      field="domain"
      label="Domain or URL"
      button="Look up"
      verb="Looking up"
      waiting="Asking the registry. Some need up to 20 seconds."
      example="example.com"
      parse={parseDomain}
      invalid={INVALID_DOMAIN}
      title={(result) => result.domain}
      filename={(result) => (result.status === "found" ? `telisik-whois-${result.domain}.json` : null)}
    >
      {(result) => (
        <>
          {result.asked && (
            <p className="mb-4 text-sm text-muted-foreground">
              <span className="font-mono wrap-anywhere">{result.asked}</span> is part of this registered domain.
            </p>
          )}
          {result.status === "found" && <Details registration={result.registration} />}
          {result.status === "not_registered" && (
            <Notice title="Not registered">The registry does not know this domain. Check the spelling.</Notice>
          )}
          {result.status === "no_rdap" && (
            <Notice title={`No RDAP for .${result.ending}`}>
              The registry of this ending does not offer registration data in a form this tool can read. IANA lists{" "}
              <ExternalLink href={`https://www.iana.org/domains/root/db/${result.ending}.html`}>where to ask instead</ExternalLink>.
            </Notice>
          )}
          <Footnote checkedAt={result.checkedAt}>
            {result.status === "found" && "Owner details are left out, because registries hide them for most domains."}
          </Footnote>
        </>
      )}
    </ServerTool>
  );
}

function Details({ registration: r }: { registration: Registration }) {
  const age = r.registeredAt ? ageInDays(r.registeredAt) : null;
  const rows = [
    ["Registrar", r.registrar],
    ["Registered", r.registeredAt && formatDate(r.registeredAt)],
    ["Age", age !== null && age >= 0 ? ageText(age) : null],
    ["Expires", r.expiresAt && formatDate(r.expiresAt)],
    ["Last changed", r.changedAt && formatDate(r.changedAt)],
    ["DNSSEC", r.dnssec === null ? null : r.dnssec ? "Signed" : "Not signed"],
    ["Status", r.states.join(", ")],
  ].flatMap(([label, value]) => (value ? [{ label: label!, value }] : []));
  return (
    <>
      {age !== null && age < NEW_DOMAIN_DAYS && (
        <div className="mb-4">
          <Notice tone="danger" title={`This domain is only ${ageText(Math.max(age, 0))} old`}>
            Scam sites often use new domains. That alone proves nothing, but be careful if it claims to be a well-known company.
          </Notice>
        </div>
      )}
      <ValueList items={rows} />
      {r.nameservers.length > 0 && (
        <ResultSection title="Name servers">
          <RowList what="name server" items={r.nameservers.map((value) => ({ value }))} />
        </ResultSection>
      )}
    </>
  );
}
