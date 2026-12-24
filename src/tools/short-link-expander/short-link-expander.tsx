"use client";

import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { Footnote, Notice } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { INVALID_URL, parseWebUrl } from "@/lib/web-url";
import { toolHref } from "@/tools/registry";
import type { ExpandResult } from "./types";

export function ShortLinkExpander() {
  return (
    <ServerTool<ExpandResult>
      slug="short-link-expander"
      field="url"
      label="Short link"
      button="Expand"
      verb="Following"
      example="https://youtu.be/jNQXAC9IVRw"
      parse={parseWebUrl}
      invalid={INVALID_URL}
      title={(result) => result.asked}
      filename={() => "telisik-link.json"}
    >
      {(result) => <Chain result={result} />}
    </ServerTool>
  );
}

function Chain({ result: { steps, failure, checkedAt } }: { result: ExpandResult }) {
  const last = steps.at(-1)!;
  // Addresses are plain text on purpose: a link here could be opened by accident.
  return (
    <>
      {!failure && steps.length === 1 && (
        <Notice title="This link does not redirect">
          {last.status < 400 ? "The address you entered is the destination." : `The site answered with an error (${last.status}), so the link may have expired.`}
        </Notice>
      )}
      <ol className="mt-4 divide-y border-y">
        {steps.map((step, index) => (
          <Step key={index} url={step.url} note={`Status ${step.status}`} destination={!failure && step === last} number={index + 1} />
        ))}
        {failure && <Step url={failure.url} note="Not opened" number={steps.length + 1} />}
      </ol>
      {failure && (
        <div className="mt-4">
          <Notice tone="danger" title="The last address could not be opened">
            {failure.message}
          </Notice>
        </div>
      )}
      {!failure && last.status >= 400 && steps.length > 1 && (
        <p className="mt-4 text-sm text-muted-foreground">The destination answered with an error ({last.status}). The page may be gone, or it blocks automatic visits.</p>
      )}
      {!failure && (
        <p className="mt-4">
          <Link href={toolHref("url-scanner", last.url)} className="underline underline-offset-4">
            Scan the destination before opening it
          </Link>
        </p>
      )}
      <Footnote checkedAt={checkedAt}>Redirects made by a script inside a page are not followed, so a page can still send you elsewhere.</Footnote>
    </>
  );
}

function Step({ url, note, destination, number }: { url: string; note: string; destination?: boolean; number: number }) {
  return (
    <li className="grid grid-cols-[2rem_minmax(0,1fr)] py-2">
      <span className="font-mono text-sm leading-7 text-muted-foreground">{number}</span>
      <div>
        {destination && <p className="text-sm font-medium">Destination</p>}
        <div className="flex flex-wrap items-start justify-end gap-x-3">
          <span className="min-w-0 flex-1 basis-40 font-mono text-sm leading-7 wrap-anywhere">{url}</span>
          <span className="text-xs leading-7 text-muted-foreground">{note}</span>
          <CopyButton value={url} what={url} />
        </div>
      </div>
    </li>
  );
}
