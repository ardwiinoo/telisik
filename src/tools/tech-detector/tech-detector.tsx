"use client";

import { CopyButton } from "@/components/copy-button";
import { Footnote, Notice, ResultSection } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { INVALID_URL, parseWebUrl } from "@/lib/web-url";
import type { Technology, TechResult } from "./types";

export function TechDetector() {
  return (
    <ServerTool<TechResult>
      slug="tech-detector"
      field="url"
      label="Website"
      button="Detect"
      example="wordpress.org"
      parse={parseWebUrl}
      invalid={INVALID_URL}
      title={(result) => result.url}
      filename={(result) => (result.technologies.length > 0 ? `telisik-tech-${new URL(result.url).hostname}.json` : null)}
    >
      {({ technologies, status, truncated, checkedAt }) => (
        <>
          {status >= 400 && (
            <Notice tone="neutral" title={`The site answered with an error (${status})`}>
              It may block automatic visits, so the results can be about an error page.
            </Notice>
          )}
          {technologies.length === 0 && (
            <div className={status >= 400 ? "mt-4" : undefined}>
              <Notice title="Nothing recognised">The site may hide what it uses, or use something this tool does not know.</Notice>
            </div>
          )}
          {Object.entries(Object.groupBy(technologies, (technology) => technology.category)).map(([category, items]) => (
            <Category key={category} name={category} items={items!} />
          ))}
          <Footnote checkedAt={checkedAt}>
            Software that leaves no trace in the page or its headers cannot be seen. {truncated && "Only the first part of this long page was read."}
          </Footnote>
        </>
      )}
    </ServerTool>
  );
}

function Category({ name, items }: { name: string; items: Technology[] }) {
  return (
    <ResultSection title={name}>
      <ul className="divide-y border-y">
        {items.map(({ name, version, evidence }) => {
          const label = version ? `${name} ${version}` : name;
          return (
            <li key={name} className="flex items-start gap-x-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="leading-7">
                  {name} {version && <span className="font-mono text-sm">{version}</span>}
                </p>
                <p className="font-mono text-xs leading-5 wrap-anywhere text-muted-foreground">{evidence}</p>
              </div>
              <CopyButton value={label} what={label} />
            </li>
          );
        })}
      </ul>
    </ResultSection>
  );
}
