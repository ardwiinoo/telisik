"use client";

import { useState } from "react";
import { ExportJsonButton } from "@/components/export-json-button";
import { ExampleButton, Notice, ResultSection, ValueList } from "@/components/result";
import { Textarea } from "@/components/ui/textarea";
import { analyzeHeaders, METHODS, type Analysis, type Hop } from "./analyze";
import { EXAMPLE_HEADERS } from "./example";

export function EmailHeaderAnalyzer() {
  const [text, setText] = useState("");
  const analysis = text.trim() ? analyzeHeaders(text) : null;

  return (
    <>
      <label htmlFor="headers" className="mb-2 block text-sm text-muted-foreground">
        Raw email headers
      </label>
      <Textarea
        id="headers"
        value={text}
        onChange={(event) => setText(event.target.value)}
        autoComplete="off"
        spellCheck={false}
        aria-describedby="headers-hint"
        className="field-sizing-fixed h-48 font-mono text-base md:text-sm"
      />
      <p id="headers-hint" className="mt-2 text-sm text-muted-foreground">
        In Gmail on a computer, open the email, then choose Show original from its menu.{" "}
        <ExampleButton onClick={() => setText(EXAMPLE_HEADERS)}>Try an example</ExampleButton>
      </p>

      <div aria-live="polite" className="mt-8">
        {text.trim() && !analysis && (
          <Notice title="These do not look like email headers">
            Copy the text that starts with lines such as Received: and From:, not the message itself. Most
            mail apps call it Show original, View source or Internet headers.
          </Notice>
        )}
        {analysis && <Signs warnings={analysis.warnings} />}
      </div>
      {analysis && <Details analysis={analysis} />}
    </>
  );
}

function Signs({ warnings }: { warnings: string[] }) {
  if (warnings.length === 0)
    return (
      <Notice tone="neutral" title="No warning signs found">
        This does not prove the email is safe. A scammer can send from a domain of their own that passes every
        check.
      </Notice>
    );
  return (
    <Notice tone="danger" title={warnings.length === 1 ? "1 warning sign" : `${warnings.length} warning signs`}>
      <ul className="space-y-2">
        {warnings.map((warning) => (
          <li key={warning}>{warning}</li>
        ))}
      </ul>
      <p className="mt-3">These are signs, not proof. When in doubt, contact the sender another way.</p>
    </Notice>
  );
}

function Details({ analysis }: { analysis: Analysis }) {
  const { reportedBy, results } = analysis.authentication;
  return (
    <>
      <ResultSection
        title="Sender"
        action={<ExportJsonButton data={analysis} filename="telisik-email-headers.json" />}
      >
        <ValueList items={analysis.summary} />
      </ResultSection>

      <ResultSection title="Authentication">
        <dl className="divide-y border-y">
          {METHODS.map((method) => {
            const result = results[method];
            const failed = result === "fail" || result === "softfail";
            return (
              <div key={method} className="grid grid-cols-[5rem_1fr] py-2 text-sm leading-7">
                <dt className="font-mono text-muted-foreground">{method.toUpperCase()}</dt>
                <dd className={failed ? "text-destructive" : undefined}>{result ?? "Not reported"}</dd>
              </div>
            );
          })}
        </dl>
        <p className="mt-2 text-sm text-muted-foreground">
          {reportedBy ? (
            <>
              Reported by <span className="font-mono wrap-anywhere">{reportedBy}</span>. Trust it only if that is
              your own mail provider.
            </>
          ) : (
            "The headers do not name the server that checked this."
          )}
        </p>
      </ResultSection>

      <ResultSection title="Route, oldest first">
        {analysis.route.length === 0 ? (
          <p className="text-sm text-muted-foreground">There are no Received headers.</p>
        ) : (
          <ol className="divide-y border-y">
            {analysis.route.map((hop, index) => (
              <Step key={index} hop={hop} />
            ))}
          </ol>
        )}
      </ResultSection>
    </>
  );
}

function Step({ hop }: { hop: Hop }) {
  return (
    <li className="py-2 text-sm leading-7">
      <p className="font-mono wrap-anywhere">
        {hop.from ?? "unknown"} <span className="text-muted-foreground">to</span> {hop.by ?? "unknown"}
      </p>
      <p className="text-muted-foreground">
        {hop.time ? hop.time.replace("T", " ").replace(".000Z", " UTC") : "Time unknown"}
        {hop.delaySeconds !== null &&
          (hop.delaySeconds < 0
            ? ", earlier than the previous step because the server clocks differ"
            : `, ${formatDelay(hop.delaySeconds)} after the previous step`)}
      </p>
    </li>
  );
}

function formatDelay(seconds: number): string {
  if (seconds < 120) return `${seconds} s`;
  if (seconds < 7_200) return `${Math.round(seconds / 60)} min`;
  return `${Math.round(seconds / 3_600)} h`;
}
