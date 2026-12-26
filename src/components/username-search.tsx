"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { ExportJsonButton } from "@/components/export-json-button";
import { ExternalLink, Notice, ResultSection } from "@/components/result";
import { Button } from "@/components/ui/button";
import { streamTool } from "@/lib/call-tool";
import { plural } from "@/lib/format";
import { ToolError } from "@/lib/tool-error";
import type { Account, Line } from "@/tools/username-checker/types";

type Search = {
  username: string;
  status: "running" | "done" | "cancelled" | "failed";
  error?: string;
  total: number;
  checked: number;
  found: Account[];
  unknown: Account[];
};

/** Asks a tool that answers with one line for each site. A new search cancels the one before it. */
export function useUsernameSearch(slug: string) {
  const [search, setSearch] = useState<Search | null>(null);
  const running = useRef<AbortController>(null);
  useEffect(() => () => running.current?.abort(), []);

  const start = useCallback(
    async (username: string) => {
      running.current?.abort();
      const { signal } = (running.current = new AbortController());
      setSearch({ username, status: "running", total: 0, checked: 0, found: [], unknown: [] });
      const update = (change: (current: Search) => Search) => setSearch((current) => (signal.aborted || !current ? current : change(current)));
      try {
        await streamTool<Line>(slug, { username }, signal, (line) =>
          update((current) => {
            if ("total" in line) return { ...current, total: line.total };
            const next = { ...current, checked: current.checked + 1 };
            if (line.status === "missing") return next;
            const { status, ...account } = line;
            return { ...next, [status]: [...current[status], account] };
          }),
        );
        // A connection that breaks off can look like a normal end.
        update((current) => (current.checked < current.total ? { ...current, status: "failed", error: "The connection was lost before every site was checked." } : { ...current, status: "done" }));
      } catch (error) {
        update((current) => ({ ...current, status: "failed", error: error instanceof ToolError ? error.message : "Something went wrong. Try again." }));
      }
    },
    [slug],
  );

  const reset = useCallback(() => {
    running.current?.abort();
    setSearch(null);
  }, []);

  const cancel = useCallback(() => {
    running.current?.abort();
    setSearch((current) => current && { ...current, status: "cancelled" });
  }, []);

  return { search, start, reset, cancel };
}

type ResultsProps = {
  search: Search;
  onCancel: () => void;
  onRetry: () => void;
  /** Start of the name of the exported file. */
  filename: string;
  /** What stands left of the buttons. */
  heading: React.ReactNode;
  /** Off when the page already says that a name is not a person. */
  warns?: boolean;
};

export function UsernameSearchResults({ search, onCancel, onRetry, filename, heading, warns = true }: ResultsProps) {
  const isRunning = search.status === "running";
  return (
    <>
      <p role="status" className="sr-only">
        {isRunning && `Checking ${search.username}`}
        {search.status === "done" && `Done. ${plural(search.found.length, "account")} found.`}
        {search.status === "cancelled" && "Cancelled"}
      </p>
      <div className="mb-4 flex min-h-8 flex-wrap items-center justify-between gap-2">
        {heading}
        {isRunning ? (
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : (
          search.checked > 0 && <ExportJsonButton data={exported(search)} filename={`${filename}-${search.username}.json`} />
        )}
      </div>
      {search.status === "failed" && (
        <div className="mb-6">
          <Notice tone="danger" role="alert">
            <p>{search.error}</p>
            <Button variant="outline" className="mt-3" onClick={onRetry}>
              Try again
            </Button>
          </Notice>
        </div>
      )}
      {(isRunning || search.checked > 0) && <Results search={search} warns={warns} />}
    </>
  );
}

const exported = ({ username, status, total, checked, found, unknown }: Search) => ({
  username, complete: status === "done", sites: total, checked, found, couldNotBeChecked: unknown.map(({ name, url }) => ({ name, url })),
});

function Results({ search: { status, total, checked, found, unknown }, warns }: { search: Search; warns: boolean }) {
  return (
    <>
      <p className="mb-2 text-sm text-muted-foreground tabular-nums">
        {total === 0 ? "Connecting" : `${checked} of ${total} sites`}
        {status === "cancelled" && ", cancelled"}
      </p>
      <div role="progressbar" aria-label="Sites checked" aria-valuemin={0} aria-valuemax={total || 1} aria-valuenow={checked} className="mb-6 h-1 bg-muted">
        <div className="h-full origin-left bg-primary" style={{ transform: `scaleX(${total ? checked / total : 0})` }} />
      </div>
      {warns && found.length > 0 && (
        <Notice tone="neutral" title="The same name does not mean the same person">
          Anyone can pick a username that someone else uses on another site. Compare more than the name before you draw a conclusion.
        </Notice>
      )}
      {found.length === 0 && status !== "running" && <Notice tone="neutral" title="No accounts found">{status === "done" ? "None of the sites that answered has a public page with this name." : "Not every site was checked."}</Notice>}
      {found.length > 0 && (
        <ResultSection title={plural(found.length, "account")} action={<CopyButton value={found.map(({ url }) => url).join("\n")} what="all links" />}>
          <ul className="divide-y border-y">
            {found.map((account) => (
              <AccountRow key={account.name} account={account} />
            ))}
          </ul>
        </ResultSection>
      )}
      {unknown.length > 0 && status !== "running" && (
        <details className="mt-8">
          <summary className="cursor-pointer font-semibold">{plural(unknown.length, "site")} could not be checked</summary>
          <p className="mt-2 text-sm text-muted-foreground">They blocked the request, were too slow or do not allow this kind of name. Open a link to look for yourself.</p>
          <ul className="mt-2 divide-y border-y">
            {unknown.map((account) => (
              <AccountRow key={account.name} account={account} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

function AccountRow({ account: { name, category, url } }: { account: Account }) {
  return (
    <li className="flex items-start gap-x-3 py-1.5">
      <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-x-4">
        <p className="text-sm leading-7 wrap-anywhere">
          {name} <span className="text-xs text-muted-foreground">{category}</span>
        </p>
        <p className="font-mono text-sm leading-7">
          <ExternalLink href={url}>{url}</ExternalLink>
        </p>
      </div>
      <CopyButton value={url} what={`${name} link`} />
    </li>
  );
}
