"use client";

import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { Footnote, Notice } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { plural } from "@/lib/format";
import { toolHref } from "@/tools/registry";
import { ENDINGS, INVALID_NAME, parseName, type AvailabilityResult, type NameStatus } from "./types";

const LABELS: Record<NameStatus["status"], { text: string; style: string }> = {
  free: { text: "Not registered", style: "text-primary" },
  taken: { text: "Taken", style: "text-muted-foreground" },
  unknown: { text: "Unknown", style: "text-foreground" },
};

export function DomainAvailability() {
  return (
    <ServerTool<AvailabilityResult>
      slug="domain-availability"
      field="name"
      label="Name, or full domain"
      button="Check"
      waiting="Asking the registries. Some need up to 20 seconds."
      example="tokobudi"
      hint={`Without an ending, these are checked: ${ENDINGS.map((ending) => `.${ending}`).join(" ")}`}
      parse={parseName}
      invalid={INVALID_NAME}
      title={(result) => result.asked}
      filename={(result) => `telisik-availability-${result.asked}.json`}
    >
      {({ names, checkedAt }) => (
        <>
          <Summary names={names} />
          <ul className="mt-6 divide-y border-y">
            {names.map(({ domain, status, reason }) => (
              <li key={domain} className="flex flex-wrap items-start justify-end gap-x-3 py-1.5">
                <span className="min-w-0 flex-1 basis-40 font-mono text-sm leading-7 wrap-anywhere">
                  {status === "taken" ? (
                    <Link href={toolHref("whois", domain)} className="underline underline-offset-4">
                      {domain}
                    </Link>
                  ) : (
                    domain
                  )}
                </span>
                <span className={`text-sm leading-7 ${LABELS[status].style}`}>
                  {LABELS[status].text}
                  {reason && <span className="text-muted-foreground">. {reason}.</span>}
                </span>
                <CopyButton value={domain} what={domain} />
              </li>
            ))}
          </ul>
          <Footnote checkedAt={checkedAt}>
            A name that is not registered can still be reserved, or sold at a higher price. Only a registrar can say what it costs. Some endings, such as .co.id, also ask for documents.
          </Footnote>
        </>
      )}
    </ServerTool>
  );
}

function Summary({ names }: { names: NameStatus[] }) {
  if (names.length === 1) {
    const [{ domain, status }] = names;
    if (status === "free") return <Notice title="Not registered">The registry does not know {domain}, so it is probably free.</Notice>;
    if (status === "taken") return <Notice tone="neutral" title="Taken">Someone has registered {domain}.</Notice>;
    return <Notice tone="neutral" title="Unknown">Whether {domain} is free could not be checked. Try again, or ask a registrar.</Notice>;
  }
  const free = names.filter(({ status }) => status === "free").length;
  return <Notice tone={free ? "accent" : "neutral"} title={free ? `${plural(free, "name")} not registered` : "No free name found"} />;
}
