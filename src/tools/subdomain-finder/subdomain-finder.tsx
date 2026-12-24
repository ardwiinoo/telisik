"use client";

import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { Footnote, Notice, RowList } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { Input } from "@/components/ui/input";
import { INVALID_DOMAIN, parseDomain } from "@/lib/domain";
import { formatDate, plural } from "@/lib/format";
import type { SubdomainResult } from "./types";

/** Thousands of rows at once would make a phone stutter. */
const ROWS = 200;

export function SubdomainFinder() {
  return (
    <ServerTool<SubdomainResult>
      slug="subdomain-finder"
      field="domain"
      label="Domain or URL"
      button="Find"
      verb="Finding subdomains of"
      waiting="Searching public certificates. This can take up to a minute."
      example="example.com"
      parse={parseDomain}
      invalid={INVALID_DOMAIN}
      title={(result) => result.domain}
      filename={(result) => (result.total > 0 ? `telisik-subdomains-${result.domain}.json` : null)}
    >
      {(result) => (result.total === 0 ? <None checkedAt={result.checkedAt} /> : <Names result={result} />)}
    </ServerTool>
  );
}

function None({ checkedAt }: { checkedAt: string }) {
  return (
    <>
      <Notice title="No subdomains found">
        No public certificate names one. Subdomains without a certificate of their own cannot be seen this way.
      </Notice>
      <Footnote checkedAt={checkedAt} />
    </>
  );
}

function Names({ result: { names, total, checkedAt } }: { result: SubdomainResult }) {
  const [filter, setFilter] = useState("");
  const wanted = filter.trim().toLowerCase();
  const matches = names.filter(({ name }) => name.includes(wanted));
  return (
    <>
      <label htmlFor="filter" className="mb-2 block text-sm text-muted-foreground">
        Filter
      </label>
      <Input
        id="filter"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        className="h-9 font-mono"
      />
      <div className="mt-4 mb-2 flex min-h-8 items-center justify-between gap-2">
        <p role="status" className="text-sm text-muted-foreground">
          {wanted ? `${matches.length} of ${plural(names.length, "name")}` : plural(total, "name")}
          {total > names.length && `. Only the first ${names.length.toLocaleString("en-US")} are kept`}
        </p>
        {matches.length > 0 && <CopyButton value={matches.map(({ name }) => name).join("\n")} what="all listed names" />}
      </div>
      <RowList
        what="subdomain"
        items={matches.slice(0, ROWS).map(({ name, newestCertificate }) => ({
          value: name,
          note: `${name.startsWith("*.") ? "Wildcard, " : ""}${formatDate(newestCertificate)}`,
        }))}
      />
      {matches.length > ROWS && (
        <p className="mt-3 text-sm text-muted-foreground">
          The first {ROWS} are shown. Use the filter to find others. Copying and exporting include all of them.
        </p>
      )}
      <Footnote checkedAt={checkedAt}>
        The date is that of the newest certificate. A name in this list may no longer be in use.
      </Footnote>
    </>
  );
}
