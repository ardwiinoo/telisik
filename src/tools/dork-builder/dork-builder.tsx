"use client";

import { ExternalLinkIcon } from "lucide-react";
import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { ExampleButton } from "@/components/result";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildQuery, EMPTY, ENGINES, searchUrl, type Engine, type Fields } from "./build";

const FIELDS: { name: keyof Fields; label: string; placeholder?: string; type?: "date" }[] = [
  { name: "words", label: "Words", placeholder: "budget 2026" },
  { name: "phrase", label: "Exact phrase", placeholder: "annual report" },
  { name: "exclude", label: "Without these words", placeholder: "template" },
  { name: "site", label: "Only on this site", placeholder: "example.com" },
  { name: "fileType", label: "File type", placeholder: "pdf" },
  { name: "inTitle", label: "Words in the title", placeholder: "login" },
  { name: "inUrl", label: "Words in the address", placeholder: "admin" },
  { name: "after", label: "After", type: "date" },
  { name: "before", label: "Before", type: "date" },
];

const EXAMPLES: { label: string; fields: Partial<Fields> }[] = [
  { label: "PDF reports on one site", fields: { phrase: "annual report", site: "example.com", fileType: "pdf" } },
  { label: "Scam reports about a shop", fields: { phrase: "shop name", inTitle: "scam" } },
  { label: "Login pages of your own site", fields: { site: "example.com", inTitle: "login" } },
];

export function DorkBuilder() {
  const [fields, setFields] = useState(EMPTY);
  const [engine, setEngine] = useState<Engine>("google");
  const { query, leftOut } = buildQuery(fields, engine);
  const labels = FIELDS.filter((field) => leftOut.includes(field.name)).map((field) => field.label);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map(({ name, label, ...input }) => (
          <div key={name}>
            <label htmlFor={`dork-${name}`} className="mb-1 block text-sm text-muted-foreground">
              {label}
            </label>
            <Input
              id={`dork-${name}`}
              value={fields[name]}
              onChange={(event) => setFields({ ...fields, [name]: event.target.value })}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              className="h-10 font-mono text-base md:text-sm"
              {...input}
            />
          </div>
        ))}
      </div>

      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
        Examples:
        {EXAMPLES.map((example) => (
          <ExampleButton key={example.label} onClick={() => setFields({ ...EMPTY, ...example.fields })}>
            {example.label}
          </ExampleButton>
        ))}
        <ExampleButton onClick={() => setFields(EMPTY)}>Clear</ExampleButton>
      </p>

      <fieldset className="mt-8">
        <legend className="mb-2 text-sm text-muted-foreground">Search engine</legend>
        <div className="flex gap-6">
          {(Object.keys(ENGINES) as Engine[]).map((key) => (
            <label key={key} className="flex min-h-9 items-center gap-2 text-sm">
              <input
                type="radio"
                checked={engine === key}
                onChange={() => setEngine(key)}
                className="size-4 accent-primary"
              />
              {ENGINES[key].name}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 border bg-popover p-4">
        <output aria-label="Query" aria-live="polite" className="block min-h-7 font-mono leading-7 wrap-anywhere">
          {query || <span className="text-muted-foreground">Fill in a field to build a query</span>}
        </output>
        {query && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a
              href={searchUrl(query, engine)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants()}
            >
              <ExternalLinkIcon aria-hidden />
              Open in {ENGINES[engine].name}
            </a>
            <CopyButton value={query} what="query" />
          </div>
        )}
      </div>
      {labels.length > 0 && (
        <p role="status" className="mt-2 text-sm text-primary">
          Left out because {ENGINES[engine].name} does not support it: {labels.join(", ")}. Google does.
        </p>
      )}
      <p className="mt-2 text-sm text-muted-foreground">
        Nothing is sent until you open the query. The search engine then receives it.
      </p>
    </>
  );
}
