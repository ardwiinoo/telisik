"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/copy-button";
import { Remarks } from "@/components/record-tool";
import { ExternalLink, Footnote, Notice, ResultSection, ValueList } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { INVALID_DOMAIN, parseDomain } from "@/lib/domain";
import type { Report, ReportList } from "@/lib/report";
import { INVALID_URL, parseWebUrl } from "@/lib/web-url";

const FIELDS = {
  url: { label: "Website", parse: parseWebUrl, invalid: INVALID_URL },
  domain: { label: "Domain or URL", parse: parseDomain, invalid: INVALID_DOMAIN },
};

type Options<Result extends Report> = {
  slug: string;
  /** Name of the input in the request body. "url" and "domain" bring their own label and check. */
  field: string;
  label?: string;
  parse?: (text: string) => string | null;
  invalid?: string;
  example: string;
  button?: string;
  verb?: string;
  hint?: string;
  /** Shown while waiting, for checks that take long. */
  waiting?: string;
  /** Small print under the result: what it does not cover. */
  about?: ReactNode;
  exported?: (result: Result) => unknown;
  /** The tool judges a risk: every report of it has a level. */
  risk?: true;
  /** Shown between the conclusion and the facts. */
  extra?: (result: Result) => ReactNode;
};

/** Makes the page of a server tool that answers with a report. */
export function reportTool<Result extends Report = Report>({ slug, field, example, button = "Check", about, risk, extra, ...options }: Options<Result>) {
  const known = FIELDS[field as keyof typeof FIELDS] as (typeof FIELDS)["url"] | undefined;
  const { label = known!.label, parse = known!.parse, invalid = known!.invalid, ...rest } = options;
  return function ReportTool() {
    return (
      <ServerTool<Result>
        slug={slug}
        field={field}
        label={label}
        button={button}
        example={example}
        parse={parse}
        invalid={invalid}
        title={(report) => report.subject}
        filename={(report) => `telisik-${slug}-${fileName(report.subject)}.json`}
        judge={risk && (({ notice }) => (notice.level ? notice : null))}
        {...rest}
      >
        {(report) => (
          <ReportView report={report} about={about}>
            {extra?.(report)}
          </ReportView>
        )}
      </ServerTool>
    );
  };
}

const fileName = (subject: string) => subject.replace(/^https?:\/\//, "").replace(/[^a-z0-9.]+/gi, "-").replace(/^-|-$/g, "").slice(0, 60);

export function ReportView({ report, about, children }: { report: Report; about?: ReactNode; children?: ReactNode }) {
  const { notice, rows = [], lists = [], remarks = [], links = [], checkedAt } = report;
  return (
    <>
      {/* A verdict stands above the report, where it is also seen while loading. */}
      {notice.level === undefined && (
        <Notice tone={notice.tone} title={notice.title}>
          {notice.text}
        </Notice>
      )}
      {children}
      {rows.length > 0 && (
        <div className="mt-6">
          <ValueList items={rows} />
        </div>
      )}
      <Remarks items={remarks} />
      {lists.map((list) => list.items.length > 0 && <List key={list.title} {...list} />)}
      {links.length > 0 && (
        <ResultSection title="Look further">
          <ul className="space-y-1">
            {links.map(({ label, href }) => (
              <li key={href}>
                {href.startsWith("/") ? (
                  <Link href={href} className="underline underline-offset-4">
                    {label}
                  </Link>
                ) : (
                  <ExternalLink href={href}>{label}</ExternalLink>
                )}
              </li>
            ))}
          </ul>
        </ResultSection>
      )}
      <Footnote checkedAt={checkedAt}>{about}</Footnote>
    </>
  );
}

function List({ title, what, items, about }: ReportList) {
  return (
    <ResultSection title={title}>
      <ul className="divide-y border-y">
        {items.map(({ value, tag, note }, index) => (
          <li key={index} className="py-2">
            <div className="flex flex-wrap items-start justify-end gap-x-3">
              <span className="min-w-0 flex-1 basis-40 font-mono text-sm leading-7 wrap-anywhere">{value}</span>
              {tag && <span className="text-xs leading-7 text-muted-foreground">{tag}</span>}
              <CopyButton value={value} what={`${what} ${value}`} />
            </div>
            {note && <p className="text-sm wrap-anywhere text-muted-foreground">{note}</p>}
          </li>
        ))}
      </ul>
      {about && <p className="mt-2 text-sm text-muted-foreground">{about}</p>}
    </ResultSection>
  );
}
