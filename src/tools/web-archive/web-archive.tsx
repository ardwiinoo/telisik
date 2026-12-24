"use client";

import { CopyButton } from "@/components/copy-button";
import { ExternalLink, Footnote, Notice, ResultSection } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { formatDate, formatTime } from "@/lib/format";
import { INVALID_URL, parseWebUrl } from "@/lib/web-url";
import type { ArchiveResult, Snapshot } from "./types";

export function WebArchive() {
  return (
    <ServerTool<ArchiveResult>
      slug="web-archive"
      field="url"
      label="Web page"
      button="Find"
      verb="Finding copies of"
      waiting="Asking the Wayback Machine. Pages with many copies can take up to 30 seconds."
      example="info.cern.ch"
      parse={parseWebUrl}
      invalid={INVALID_URL}
      title={(result) => result.url}
      filename={(result) => (result.status === "found" ? "telisik-archive.json" : null)}
    >
      {(result) =>
        result.status === "none" ? (
          <>
            <Notice title="No copies found">
              The Wayback Machine never saved this page. Other pages of the site may still be there. You can{" "}
              <ExternalLink href="https://web.archive.org/save">save a copy now</ExternalLink>.
            </Notice>
            <Footnote checkedAt={result.checkedAt} />
          </>
        ) : (
          <>
            <ul className="divide-y border-y">
              {result.latest && <Copy label="Latest" copy={result.latest} />}
              {result.first && <Copy label="First" copy={result.first} />}
            </ul>
            {(!result.first || !result.latest) && <p className="mt-3 text-sm text-destructive">Part of this could not be loaded. Look again in a minute.</p>}
            <ResultSection title="One copy per year">
              {result.yearly ? (
                <ul className="divide-y border-y">
                  {result.yearly.map((copy) => (
                    <Copy key={copy.link} label={copy.takenAt.slice(0, 4)} copy={copy} />
                  ))}
                </ul>
              ) : (
                <p className="text-destructive">This list could not be loaded. Look again in a minute.</p>
              )}
            </ResultSection>
            <Footnote checkedAt={result.checkedAt}>Links open archived pages at web.archive.org.</Footnote>
          </>
        )
      }
    </ServerTool>
  );
}

function Copy({ label, copy: { takenAt, link, status } }: { label: string; copy: Snapshot }) {
  return (
    <li className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-start gap-x-3 py-1.5">
      <span className="text-sm leading-7 text-muted-foreground">{label}</span>
      <span className="text-sm leading-7">
        <ExternalLink href={link}>
          <time dateTime={takenAt} title={formatTime(takenAt)}>
            {formatDate(takenAt)}
          </time>
        </ExternalLink>
        {status && status !== "200" && <span className="ml-2 text-xs text-muted-foreground">{status.startsWith("3") ? "Redirect" : `Status ${status}`}</span>}
      </span>
      <CopyButton value={link} what={`link to the copy of ${formatDate(takenAt)}`} />
    </li>
  );
}
