"use client";

import { Footnote, Notice } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { INVALID_DOMAIN, parseDomain } from "@/lib/domain";
import { plural } from "@/lib/format";
import { TYPES, type PropagationResult } from "./types";

const SECOND = { field: "type", label: "Type of record", initial: "A", choices: TYPES };

export function DnsPropagation() {
  return (
    <ServerTool<PropagationResult>
      slug="dns-propagation"
      field="domain"
      second={SECOND}
      label="Domain or URL"
      button="Compare"
      verb="Comparing"
      example="telisik.ardwiinoo.my.id"
      parse={parseDomain}
      invalid={INVALID_DOMAIN}
      skeleton={["", "", "", "", "", ""]}
      title={(result) => `${result.domain} ${result.type}`}
      filename={(result) => (result.status === "not_found" ? null : `telisik-propagation-${result.domain}-${result.type.toLowerCase()}.json`)}
    >
      {(result) => (
        <>
          <Verdict result={result} />
          {result.status !== "not_found" && (
            <ul className="mt-6 divide-y border-y">
              {result.answers.map(({ resolver, records, ttl, isCommon }) => (
                <li key={resolver} className="py-2 sm:grid sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:gap-x-4">
                  <span className="text-sm leading-7 text-muted-foreground">{resolver}</span>
                  <span className="block min-w-0 font-mono text-sm leading-7 wrap-anywhere">
                    {records === null ? <span className="font-sans text-muted-foreground">Did not answer</span> : records.length === 0 ? "No records" : records.map((record) => <span key={record} className="block">{record}</span>)}
                  </span>
                  <span className="text-xs leading-7 text-muted-foreground">
                    {records !== null && !isCommon && <span className="text-destructive">Different</span>}
                    {records !== null && !isCommon && ttl !== null && ", "}
                    {ttl !== null && `TTL ${ttl}s`}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Footnote checkedAt={result.checkedAt}>
            These are six public services, not every DNS server in the world. The TTL is how long a service may keep its answer before it asks again.
          </Footnote>
        </>
      )}
    </ServerTool>
  );
}

function Verdict({ result: { status, answers, type } }: { result: PropagationResult }) {
  const answered = answers.filter(({ records }) => records !== null);
  if (status === "not_found")
    return <Notice title="Not found in DNS">None of the services knows this name. A new domain or subdomain can take a while to appear.</Notice>;
  if (status === "agree")
    return (
      <Notice title={answered[0].records!.length === 0 ? `No service has a ${type} record` : `All ${answered.length} services that answered agree`}>
        {answered[0].records!.length === 0 ? "They agree that there is none. If you have just added it, try again later." : "If this is the new value, the change has arrived here."}
      </Notice>
    );
  const others = answered.filter(({ isCommon }) => !isCommon);
  const wait = Math.max(0, ...others.map(({ ttl }) => ttl ?? 0));
  return (
    <Notice tone="neutral" title={`${plural(others.length, "service")} of ${answered.length} gave a different answer`}>
      {wait > 0 && `After a change, they ask again within ${wait < 120 ? plural(wait, "second") : wait < 7200 ? plural(Math.ceil(wait / 60), "minute") : plural(Math.ceil(wait / 3600), "hour")}. `}
      {type === "TXT"
        ? "Some services shorten a long list of TXT records, which also shows as a difference."
        : "Differences are normal for large sites, which give each region its own address."}
    </Notice>
  );
}
