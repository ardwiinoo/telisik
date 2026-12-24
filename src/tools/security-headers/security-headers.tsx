"use client";

import { CircleAlertIcon, CircleCheckIcon, CircleXIcon } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { Footnote, Notice, ResultSection } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { plural } from "@/lib/format";
import { INVALID_URL, parseWebUrl } from "@/lib/web-url";
import type { Check, HeadersResult, Rating } from "./types";

const RATINGS: Record<Rating, { label: string; Icon: typeof CircleCheckIcon; className: string }> = {
  good: { label: "Good", Icon: CircleCheckIcon, className: "text-primary" },
  weak: { label: "Weak", Icon: CircleAlertIcon, className: "text-foreground" },
  missing: { label: "Missing", Icon: CircleXIcon, className: "text-destructive" },
};

export function SecurityHeaders() {
  return (
    <ServerTool<HeadersResult>
      slug="security-headers"
      field="url"
      label="Website"
      button="Check"
      example="example.com"
      parse={parseWebUrl}
      invalid={INVALID_URL}
      title={(result) => result.url}
      filename={(result) => `telisik-headers-${new URL(result.url).hostname}.json`}
    >
      {({ checks, cookies, status, checkedAt }) => (
        <>
          <p className="mb-4">
            {checks.filter((check) => check.rating === "good").length} of {checks.length} protections are good.
          </p>
          {status >= 400 && (
            <div className="mb-4">
              <Notice tone="neutral" title={`The site answered with an error (${status})`}>
                It may block automatic visits, so a browser could get different headers.
              </Notice>
            </div>
          )}
          <ul className="divide-y border-y">
            {checks.map((check) => (
              <Row key={check.name} check={check} />
            ))}
          </ul>
          <ResultSection title="Cookies">
            {cookies.total === 0 && <p>This page sets no cookies on the first visit.</p>}
            {cookies.total > 0 && cookies.problems.length === 0 && <p>{plural(cookies.total, "cookie")}, all with Secure, HttpOnly and SameSite.</p>}
            {cookies.problems.length > 0 && (
              <>
                <p className="mb-2 text-sm text-muted-foreground">
                  {cookies.problems.length} of {plural(cookies.total, "cookie")} lack a protection. Login cookies need all three. A cookie that a
                  script on the page must read cannot use HttpOnly.
                </p>
                <ul className="divide-y border-y">
                  {cookies.problems.map(({ name, missing }, index) => (
                    <li key={index} className="flex flex-wrap justify-between gap-x-4 py-2 text-sm leading-7">
                      <span className="font-mono wrap-anywhere">{name}</span>
                      <span className="text-muted-foreground">Without {missing.join(", ")}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </ResultSection>
          <Footnote checkedAt={checkedAt}>Only this page and its headers are checked, not rules written inside the page.</Footnote>
        </>
      )}
    </ServerTool>
  );
}

function Row({ check: { name, rating, value, advice } }: { check: Check }) {
  const { label, Icon, className } = RATINGS[rating];
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h3 className="font-medium wrap-anywhere">{name}</h3>
        <span className={`flex items-center gap-1.5 text-sm ${className}`}>
          <Icon aria-hidden className="size-4" />
          {label}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{advice}</p>
      {value && (
        <div className="mt-1 flex items-start gap-x-3">
          <span className="max-h-40 min-w-0 flex-1 overflow-y-auto font-mono text-sm leading-7 wrap-anywhere" tabIndex={value.length > 400 ? 0 : undefined}>
            {value}
          </span>
          <CopyButton value={value} what={name} />
        </div>
      )}
    </li>
  );
}
