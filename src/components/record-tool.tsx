"use client";

import type { ReactNode } from "react";
import { CopyButton } from "@/components/copy-button";
import { Footnote, Notice, ResultSection } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { INVALID_DOMAIN, parseDomain } from "@/lib/domain";
import type { RecordReport } from "@/tools/dns-lookup/report";

type Options = {
  slug: string;
  /** The type of record, such as MX. */
  type: string;
  example: string;
  /** Small print under the result. */
  about: ReactNode;
};

/** Makes the page of a tool that explains one kind of DNS record. */
export function recordTool({ slug, type, example, about }: Options) {
  return function RecordTool() {
    return (
      <ServerTool<RecordReport>
        slug={slug}
        field="domain"
        label="Domain or URL"
        button="Look up"
        verb="Looking up"
        example={example}
        parse={parseDomain}
        invalid={INVALID_DOMAIN}
        title={(result) => result.domain}
        filename={(result) => (result.status === "found" ? `telisik-${type.toLowerCase()}-${result.domain}.json` : null)}
      >
        {(result) =>
          result.status === "not_found" ? (
            <Notice title="Not found in DNS">Check the spelling. If it is right, the domain is not registered or has been turned off.</Notice>
          ) : (
            <>
              <Notice tone={result.notice.tone} title={result.notice.title}>
                {result.notice.text}
              </Notice>
              {result.records.length > 0 && (
                <ResultSection title={`${type} records`}>
                  <ul className="divide-y border-y">
                    {result.records.map(({ value, ttl, meaning }, index) => (
                      <li key={index} className="py-2">
                        <div className="flex flex-wrap items-start justify-end gap-x-3">
                          <span className="min-w-0 flex-1 basis-40 font-mono text-sm leading-7 wrap-anywhere">{value}</span>
                          <span className="text-xs leading-7 text-muted-foreground">TTL {ttl}s</span>
                          <CopyButton value={value} what={`${type} record ${value}`} />
                        </div>
                        {meaning && <p className="text-sm wrap-anywhere text-muted-foreground">{meaning}</p>}
                      </li>
                    ))}
                  </ul>
                </ResultSection>
              )}
              <Remarks items={result.remarks} />
              <Footnote checkedAt={result.checkedAt}>{about}</Footnote>
            </>
          )
        }
      </ServerTool>
    );
  };
}

/** Points to fix or to know, in plain sentences. */
export function Remarks({ items, title = "Good to know" }: { items: string[]; title?: string }) {
  return (
    items.length > 0 && (
      <ResultSection title={title}>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {items.map((item) => (
            <li key={item} className="wrap-anywhere">
              {item}
            </li>
          ))}
        </ul>
      </ResultSection>
    )
  );
}
