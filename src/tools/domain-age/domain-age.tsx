"use client";

import { Remarks } from "@/components/record-tool";
import { ExternalLink, Footnote, ValueList } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { INVALID_DOMAIN, parseDomain } from "@/lib/domain";
import { formatDate, plural } from "@/lib/format";
import { ageInDays, type Registration, type WhoisResult } from "@/tools/whois/types";
import { judgeAge } from "./judge";

const EXPIRES_SOON_DAYS = 30;

export function DomainAge() {
  return (
    <ServerTool<WhoisResult>
      slug="domain-age"
      field="domain"
      label="Domain or URL"
      button="Check"
      waiting="Asking the registry. Some need up to 20 seconds."
      example="example.com"
      parse={parseDomain}
      invalid={INVALID_DOMAIN}
      judge={(result) => judgeAge(result)}
      title={(result) => result.domain}
      filename={(result) => (result.status === "found" ? `telisik-age-${result.domain}.json` : null)}
    >
      {(result) => (
        <>
          {result.status === "found" && <Age registration={result.registration} />}
          {result.status === "no_rdap" && (
            <p>
              IANA lists <ExternalLink href={`https://www.iana.org/domains/root/db/${result.ending}.html`}>where to ask instead</ExternalLink>.
            </p>
          )}
          <Footnote checkedAt={result.checkedAt}>
            {result.asked && `${result.asked} is part of ${result.domain}. `}
            The date is of the current registration. A name that expired and was registered again starts over.
          </Footnote>
        </>
      )}
    </ServerTool>
  );
}

function Age({ registration: { registeredAt, expiresAt } }: { registration: Registration }) {
  const left = expiresAt === null ? null : -ageInDays(expiresAt);
  const rows = [
    ...(registeredAt ? [{ label: "Registered", value: formatDate(registeredAt) }] : []),
    ...(expiresAt ? [{ label: "Paid until", value: formatDate(expiresAt) }] : []),
  ];
  return (
    <>
      {rows.length > 0 && <ValueList items={rows} />}
      {left !== null && left <= EXPIRES_SOON_DAYS && <Remarks items={[left < 0 ? "The registration has run out. The owner can usually still renew it for a while." : `The registration runs out in ${plural(left, "day")} if it is not renewed.`]} />}
    </>
  );
}
