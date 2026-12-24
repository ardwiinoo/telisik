"use client";

import { CopyButton } from "@/components/copy-button";
import { Notice } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { INVALID_DOMAIN, parseDomain } from "@/lib/domain";
import { RECORD_TYPES, type DnsGroup, type DnsResult } from "./types";

export function DnsLookup() {
  return (
    <ServerTool<DnsResult>
      slug="dns-lookup"
      field="domain"
      label="Domain or URL"
      button="Look up"
      verb="Looking up"
      example="example.com"
      parse={parseDomain}
      invalid={INVALID_DOMAIN}
      skeleton={RECORD_TYPES}
      title={(result) => result.domain}
      filename={(result) => (result.status === "found" ? `telisik-dns-${result.domain}.json` : null)}
    >
      {(result) =>
        result.status === "not_found" ? (
          <Notice title="Not found in DNS">
            Check the spelling. If it is right, the domain is not registered or has been turned off.
          </Notice>
        ) : (
          <div className="divide-y border-y">
            {result.groups.map((group) => (
              <Group key={group.type} group={group} />
            ))}
          </div>
        )
      }
    </ServerTool>
  );
}

function Group({ group }: { group: DnsGroup }) {
  return (
    <section className="grid grid-cols-[4rem_minmax(0,1fr)] py-2">
      <h3 className="font-mono text-sm leading-7 text-muted-foreground">{group.type}</h3>
      {group.records.length > 0 ? (
        <ul>
          {group.records.map((record, index) => (
            <li key={index} className="flex flex-wrap items-start justify-end gap-x-3">
              <span className="min-w-0 flex-1 basis-40 font-mono text-sm leading-7 wrap-anywhere">
                {record.value}
              </span>
              <span className="text-xs leading-7 text-muted-foreground">TTL {record.ttl}s</span>
              <CopyButton value={record.value} what={`${group.type} record ${record.value}`} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm leading-7 text-muted-foreground">
          {group.status === "failed" ? (
            <span className="text-destructive">Could not be fetched. Look up again to retry.</span>
          ) : (
            "No records"
          )}
        </p>
      )}
    </section>
  );
}
