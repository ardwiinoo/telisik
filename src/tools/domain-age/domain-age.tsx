"use client";

import { Remarks } from "@/components/record-tool";
import { ExternalLink, Footnote, Notice, ValueList } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { INVALID_DOMAIN, parseDomain } from "@/lib/domain";
import { formatDate, plural } from "@/lib/format";
import { ageInDays, NEW_DOMAIN_DAYS, type Registration, type WhoisResult } from "@/tools/whois/types";
import { exactAge } from "./age";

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
      title={(result) => result.domain}
      filename={(result) => (result.status === "found" ? `telisik-age-${result.domain}.json` : null)}
    >
      {(result) => (
        <>
          {result.status === "found" && <Age registration={result.registration} />}
          {result.status === "not_registered" && <Notice title="Not registered">The registry does not know this domain, so it has no age. Check the spelling.</Notice>}
          {result.status === "no_rdap" && (
            <Notice tone="neutral" title="Age unknown">
              The registry of .{result.ending} does not offer registration dates in a form this tool can read. IANA lists{" "}
              <ExternalLink href={`https://www.iana.org/domains/root/db/${result.ending}.html`}>where to ask instead</ExternalLink>.
            </Notice>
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
  const days = registeredAt === null ? null : ageInDays(registeredAt);
  const left = expiresAt === null ? null : -ageInDays(expiresAt);
  const rows = [
    ...(registeredAt ? [{ label: "Registered", value: formatDate(registeredAt) }] : []),
    ...(expiresAt ? [{ label: "Paid until", value: formatDate(expiresAt) }] : []),
  ];
  return (
    <>
      {days === null || days < 0 ? (
        <Notice tone="neutral" title="Age unknown">The registry answered, but does not publish when this domain was registered.</Notice>
      ) : days < NEW_DOMAIN_DAYS ? (
        <Notice tone="danger" title={exactAge(registeredAt!)}>
          This is a new domain. Scam sites often use them. That alone proves nothing, but be careful if it claims to be a well-known company.
        </Notice>
      ) : (
        <Notice title={exactAge(registeredAt!)}>{days < 365 ? "Less than a year old. Legitimate new businesses look the same, so check other signs too." : "An old domain is a good sign, but no proof. Old names are also bought or hacked."}</Notice>
      )}
      {rows.length > 0 && (
        <div className="mt-6">
          <ValueList items={rows} />
        </div>
      )}
      {left !== null && left <= EXPIRES_SOON_DAYS && <Remarks items={[left < 0 ? "The registration has run out. The owner can usually still renew it for a while." : `The registration runs out in ${plural(left, "day")} if it is not renewed.`]} />}
    </>
  );
}
