"use client";

import { Remarks } from "@/components/record-tool";
import { Footnote, Notice, ResultSection, RowList } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { INVALID_DOMAIN, parseDomain } from "@/lib/domain";
import type { DnssecResult } from "./types";

const VERDICTS = {
  valid: { tone: "accent", title: "Signed and valid", text: "Resolvers that check signatures can tell when someone forges the DNS of this domain." },
  unsigned: { tone: "neutral", title: "Not signed", text: "DNSSEC is off. That is common and not a fault. Turning it on protects visitors against forged DNS answers." },
  unlinked: { tone: "danger", title: "Signed, but the registry does not know", text: "The domain has keys, but there is no DS record above it, so resolvers ignore the signatures. Add the DS record at the company where the domain is registered." },
  broken: { tone: "danger", title: "DNSSEC is broken", text: "Resolvers that check signatures refuse this domain, so many people cannot open the site or send email to it. Fix the DS record at the registrar, or remove it to turn DNSSEC off." },
  unclear: { tone: "neutral", title: "Signed, but not confirmed", text: "There are keys and a DS record, but the resolver did not confirm the signature. It may not support the algorithm." },
} as const;

export function DnssecChecker() {
  return (
    <ServerTool<DnssecResult>
      slug="dnssec-checker"
      field="domain"
      label="Domain or URL"
      button="Check"
      example="pandi.id"
      parse={parseDomain}
      invalid={INVALID_DOMAIN}
      title={(result) => result.domain}
      filename={(result) => (result.status === "not_found" ? null : `telisik-dnssec-${result.domain}.json`)}
    >
      {(result) => {
        if (result.status === "not_found")
          return <Notice title="Not found in DNS">Check the spelling. If it is right, the domain is not registered or has been turned off.</Notice>;
        const verdict = VERDICTS[result.status];
        const { keys, links } = result;
        const remarks = links.filter((link) => !link.hasKey).map((link) => `The registry points to key ${link.tag}, which the domain does not have.${links.some((other) => other.hasKey) ? " It may be left over from a change of keys." : ""}`);
        if ([...keys, ...links].some((item) => item.isOutdated)) remarks.push("Some algorithms are outdated. ECDSA P-256 with SHA-256 is the usual choice now.");
        return (
          <>
            <Notice tone={verdict.tone} title={verdict.title}>
              {verdict.text}
            </Notice>
            {links.length > 0 && (
              <ResultSection title="DS records at the registry">
                <RowList what="DS record" items={links.map(({ tag, algorithm, digest, isOutdated }) => ({ value: `${tag} ${algorithm}, ${digest}`, note: isOutdated && "outdated" }))} />
              </ResultSection>
            )}
            {keys.length > 0 && (
              <ResultSection title="Keys of the domain">
                <RowList what="key" items={keys.map(({ tag, algorithm, role, isOutdated }) => ({ value: `${tag} ${algorithm}`, note: `${role}${isOutdated ? ", outdated" : ""}` }))} />
              </ResultSection>
            )}
            <Remarks items={remarks} />
            <Footnote checkedAt={result.checkedAt}>
              {result.asked && `${result.asked} is part of ${result.domain}, which is where DNSSEC is set up. `}
              Cloudflare&apos;s resolver checked the signatures.
            </Footnote>
          </>
        );
      }}
    </ServerTool>
  );
}
