"use client";

import { domAnimation, LazyMotion, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { CopyButton } from "@/components/copy-button";
import { ExportJsonButton } from "@/components/export-json-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { callTool } from "@/lib/call-tool";
import { parseDomain } from "@/lib/domain";
import { ToolError } from "@/lib/tool-error";
import { INVALID_DOMAIN, RECORD_TYPES, type DnsGroup, type DnsResult } from "./types";

const EXAMPLE = "example.com";

type State =
  | { status: "idle" }
  | { status: "invalid" }
  | { status: "loading"; domain: string }
  | { status: "failed"; domain: string; message: string }
  | { status: "done"; result: DnsResult };

export function DnsLookup() {
  const [text, setText] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  const running = useRef<AbortController>(null);

  const lookUp = useCallback(async (input: string) => {
    running.current?.abort();
    setText(input);
    const domain = parseDomain(input);
    if (!domain) return setState({ status: "invalid" });

    const controller = new AbortController();
    running.current = controller;
    setState({ status: "loading", domain });
    // Keeps the address shareable. The fragment is never sent to the server.
    history.replaceState(null, "", `#q=${encodeURIComponent(domain)}`);
    try {
      const result = await callTool<DnsResult>("dns-lookup", { domain }, controller.signal);
      if (!controller.signal.aborted) setState({ status: "done", result });
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = error instanceof ToolError ? error.message : "Something went wrong. Try again.";
      setState({ status: "failed", domain, message });
    }
  }, []);

  useEffect(() => {
    function lookUpFromAddress() {
      const input = new URLSearchParams(location.hash.slice(1)).get("q");
      if (input) void lookUp(input);
    }
    lookUpFromAddress();
    window.addEventListener("hashchange", lookUpFromAddress);
    return () => {
      window.removeEventListener("hashchange", lookUpFromAddress);
      running.current?.abort();
    };
  }, [lookUp]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void lookUp(text);
  }

  const invalid = state.status === "invalid";
  return (
    <>
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="domain" className="mb-2 block text-sm text-muted-foreground">
          Domain or URL
        </label>
        <div className="flex gap-2">
          <Input
            id="domain"
            value={text}
            onChange={(event) => setText(event.target.value)}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={invalid}
            aria-describedby="domain-hint"
            className="h-11 font-mono text-base md:text-base"
          />
          <Button type="submit" className="h-11 px-4">
            Look up
          </Button>
        </div>
        <p id="domain-hint" className="mt-2 text-sm text-muted-foreground">
          {invalid && (
            <span role="alert" className="block text-destructive">
              {INVALID_DOMAIN}
            </span>
          )}
          Try{" "}
          <button
            type="button"
            onClick={() => void lookUp(EXAMPLE)}
            className="font-mono text-foreground underline underline-offset-4"
          >
            {EXAMPLE}
          </button>
        </p>
      </form>

      <p role="status" className="sr-only">
        {state.status === "loading" && `Looking up ${state.domain}`}
        {state.status === "done" && `Results for ${state.result.domain} are ready`}
      </p>

      <div className="mt-8">
        {state.status === "loading" && <ResultSkeleton />}
        {state.status === "failed" && (
          <div role="alert" className="border-l-2 border-destructive pl-4">
            <p>{state.message}</p>
            <Button variant="outline" className="mt-3" onClick={() => void lookUp(state.domain)}>
              Try again
            </Button>
          </div>
        )}
        {state.status === "done" && <Result key={state.result.lookedUpAt} result={state.result} />}
      </div>
    </>
  );
}

function ResultSkeleton() {
  return (
    <div aria-hidden className="divide-y border-y" data-testid="skeleton">
      {RECORD_TYPES.map((type) => (
        <div key={type} className="grid grid-cols-[4rem_1fr] items-center py-3">
          <span className="font-mono text-sm text-muted-foreground">{type}</span>
          <Skeleton className="h-5 w-3/5" />
        </div>
      ))}
    </div>
  );
}

function Result({ result }: { result: DnsResult }) {
  const reducedMotion = useReducedMotion();
  return (
    <LazyMotion features={domAnimation} strict>
      <m.div
        initial={reducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
      >
        {result.status === "not_found" ? (
          <div className="border-l-2 border-primary pl-4">
            <p>
              <span className="font-mono break-all">{result.domain}</span> was not found in DNS.
            </p>
            <p className="mt-1 text-muted-foreground">
              Check the spelling. If it is right, the domain is not registered or has been turned off.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-mono font-medium break-all">{result.domain}</h2>
              <ExportJsonButton data={result} filename={`telisik-dns-${result.domain}.json`} />
            </div>
            <div className="divide-y border-y">
              {result.groups.map((group) => (
                <Group key={group.type} group={group} />
              ))}
            </div>
          </>
        )}
      </m.div>
    </LazyMotion>
  );
}

function Group({ group }: { group: DnsGroup }) {
  return (
    <section className="grid grid-cols-[4rem_minmax(0,1fr)] py-2">
      <h3 className="font-mono text-sm leading-7 text-muted-foreground">{group.type}</h3>
      {group.records.length > 0 ? (
        <ul>
          {group.records.map((record, index) => (
            <li key={index} className="flex flex-wrap items-start justify-end gap-x-3">
              <span className="min-w-0 flex-1 basis-40 font-mono text-sm leading-7 wrap-anywhere">
                {record.value}
              </span>
              <span className="text-xs leading-7 text-muted-foreground">TTL {record.ttl}s</span>
              <CopyButton value={record.value} what={`${group.type} record ${record.value}`} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm leading-7 text-muted-foreground">
          {group.status === "failed" ? (
            <span className="text-destructive">Could not be fetched. Look up again to retry.</span>
          ) : (
            "No records"
          )}
        </p>
      )}
    </section>
  );
}
