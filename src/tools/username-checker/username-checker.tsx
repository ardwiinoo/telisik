"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { CopyButton } from "@/components/copy-button";
import { ExportJsonButton } from "@/components/export-json-button";
import { ExampleButton, ExternalLink, Footnote, Notice, ResultSection } from "@/components/result";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { streamTool } from "@/lib/call-tool";
import { plural } from "@/lib/format";
import { ToolError } from "@/lib/tool-error";
import { INVALID_USERNAME, parseUsername } from "@/lib/username";
import type { Account, Line } from "./types";

const EXAMPLE = "torvalds";

type Search = {
  username: string;
  status: "running" | "done" | "cancelled" | "failed";
  error?: string;
  total: number;
  checked: number;
  found: Account[];
  unknown: Account[];
};

export function UsernameChecker() {
  const [text, setText] = useState("");
  const [isInvalid, setIsInvalid] = useState(false);
  const [search, setSearch] = useState<Search | null>(null);
  const running = useRef<AbortController>(null);
  useEffect(() => () => running.current?.abort(), []);

  const start = useCallback(async (input: string) => {
    running.current?.abort();
    setText(input);
    const username = parseUsername(input);
    setIsInvalid(!username);
    if (!username) return setSearch(null);
    // Keeps the address shareable. The fragment is never sent to the server.
    history.replaceState(null, "", `#q=${encodeURIComponent(username)}`);

    const { signal } = (running.current = new AbortController());
    setSearch({ username, status: "running", total: 0, checked: 0, found: [], unknown: [] });
    const update = (change: (current: Search) => Search) => setSearch((current) => (signal.aborted || !current ? current : change(current)));
    try {
      await streamTool<Line>("username-checker", { username }, signal, (line) =>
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
  }, []);

  function cancel() {
    running.current?.abort();
    setSearch((current) => current && { ...current, status: "cancelled" });
  }

  useEffect(() => {
    function readAddress() {
      const input = new URLSearchParams(location.hash.slice(1)).get("q");
      if (input) void start(input);
    }
    readAddress();
    window.addEventListener("hashchange", readAddress);
    return () => window.removeEventListener("hashchange", readAddress);
  }, [start]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void start(text);
  }

  const isRunning = search?.status === "running";
  return (
    <>
      {/* The field has no name, so a form sent before the page is ready cannot put it in the address. */}
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="tool-input" className="mb-2 block text-sm text-muted-foreground">
          Username
        </label>
        <div className="flex gap-2">
          <Input
            id="tool-input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={isInvalid}
            aria-describedby="tool-hint"
            className="h-11 font-mono text-base md:text-base"
          />
          <Button type="submit" className="h-11 px-4">
            Check
          </Button>
        </div>
        <div id="tool-hint" className="mt-2 text-sm text-muted-foreground">
          {isInvalid && (
            <span role="alert" className="block text-destructive">
              {INVALID_USERNAME}
            </span>
          )}
          <p>
            Telisik asks each site for the public page of this name. The sites see Telisik, not you.{" "}
            <ExampleButton onClick={() => void start(EXAMPLE)}>Try an example</ExampleButton>
          </p>
        </div>
      </form>

      <p role="status" className="sr-only">
        {search?.status === "running" && `Checking ${search.username}`}
        {search?.status === "done" && `Done. ${plural(search.found.length, "account")} found.`}
        {search?.status === "cancelled" && "Cancelled"}
      </p>
      {search && (
        <div className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="min-w-0 font-mono font-medium wrap-anywhere">{search.username}</h2>
            {isRunning ? (
              <Button variant="outline" onClick={cancel}>
                Cancel
              </Button>
            ) : (
              search.checked > 0 && <ExportJsonButton data={exported(search)} filename={`telisik-username-${search.username}.json`} />
            )}
          </div>
          {search.status === "failed" && (
            <div className="mb-6">
              <Notice tone="danger" role="alert">
                <p>{search.error}</p>
                <Button variant="outline" className="mt-3" onClick={() => void start(search.username)}>
                  Try again
                </Button>
              </Notice>
            </div>
          )}
          {(isRunning || search.checked > 0) && <Results search={search} />}
        </div>
      )}
      <Footnote>
        Sites that refuse automated checks, such as Facebook, Reddit and Medium, are not in the list. Adult and dating sites are left out on purpose. The list is based on{" "}
        <ExternalLink href="https://github.com/WebBreacher/WhatsMyName">WhatsMyName</ExternalLink> by Micah Hoffman and contributors,{" "}
        <ExternalLink href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</ExternalLink>.
      </Footnote>
    </>
  );
}

const exported = ({ username, status, total, checked, found, unknown }: Search) => ({
  username, complete: status === "done", sites: total, checked, found, couldNotBeChecked: unknown.map(({ name, url }) => ({ name, url })),
});

function Results({ search: { status, total, checked, found, unknown } }: { search: Search }) {
  return (
    <>
      <p className="mb-2 text-sm text-muted-foreground tabular-nums">
        {total === 0 ? "Connecting" : `${checked} of ${total} sites`}
        {status === "cancelled" && ", cancelled"}
      </p>
      <div role="progressbar" aria-label="Sites checked" aria-valuemin={0} aria-valuemax={total || 1} aria-valuenow={checked} className="mb-6 h-1 bg-muted">
        <div className="h-full origin-left bg-primary" style={{ transform: `scaleX(${total ? checked / total : 0})` }} />
      </div>
      {found.length > 0 && (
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
