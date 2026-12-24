"use client";

import { useId, useRef, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { ExportJsonButton } from "@/components/export-json-button";
import { ExampleButton, Footnote, Notice, ResultSection, RowList } from "@/components/result";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { InputError, type TextResult } from "@/lib/text-tool";

const MAX_INPUT = 1_000_000;
/** More than this slows the page down. Copying and exporting still give everything. */
const MAX_SHOWN = 20_000;
const MAX_ROWS = 200;

type Mode<Id extends string> = { id: Id; label: string; example: string };
type Options<Id extends string> = {
  /** Name of the input field. */
  label: string;
  /** Ways to convert the input, the default one first. A tool with one way needs one mode. */
  modes: readonly [Mode<Id>, ...Mode<Id>[]];
  /** Name of the group of modes. */
  modesLabel?: string;
  /** A second, short input, such as a key. */
  extra?: { label: string; example: string };
  hint?: string;
  /** Small print under the result: what the tool does not do. */
  about?: string;
  /** Name of the exported file, without extension. */
  filename?: string;
  /** Throws InputError when the input cannot be converted. */
  run: (text: string, options: { mode: Id; extra: string }) => TextResult | Promise<TextResult>;
};
type Outcome = { result: TextResult } | { error: string } | null;

/** Makes the page of a tool that turns text into something else, in the browser, while the user types. */
export function textTool<Id extends string>({ label, modes, modesLabel = "Direction", extra, hint, about, filename, run }: Options<Id>) {
  return function TextTool() {
    const id = useId();
    const [input, setInput] = useState({ text: "", extra: "", mode: modes[0].id });
    const [outcome, setOutcome] = useState<Outcome>(null);
    const turn = useRef(0);

    async function change(part: Partial<typeof input>) {
      const next = { ...input, ...part };
      setInput(next);
      const current = ++turn.current;
      const done = await convert(next);
      // Hashing takes a moment. An older answer must not replace a newer one.
      if (current === turn.current) setOutcome(done);
    }

    async function convert({ text, ...options }: typeof input): Promise<Outcome> {
      if (!text) return null;
      if (text.length > MAX_INPUT) return { error: "This text is too long. The limit is 1 million characters, so convert it in parts." };
      try {
        return { result: await run(text, options) };
      } catch (error) {
        return { error: error instanceof InputError ? error.message : "This text could not be converted. Check it, then try again." };
      }
    }

    const mode = modes.find((item) => item.id === input.mode)!;
    return (
      <>
        {modes.length > 1 && (
          <fieldset className="mb-4">
            <legend className="mb-1 text-sm text-muted-foreground">{modesLabel}</legend>
            <div className="flex flex-wrap gap-x-6">
              {modes.map((item) => (
                <label key={item.id} className="flex min-h-9 items-center gap-2 text-sm">
                  <input
                    type="radio"
                    // Groups the options for the arrow keys. There is no form that could send it.
                    name={`${id}-mode`}
                    checked={input.mode === item.id}
                    onChange={() => change({ mode: item.id })}
                    className="size-4 accent-primary"
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {extra && (
          <div className="mb-4">
            <label htmlFor={`${id}-extra`} className="mb-2 block text-sm text-muted-foreground">
              {extra.label}
            </label>
            <Input
              id={`${id}-extra`}
              value={input.extra}
              onChange={(event) => change({ extra: event.target.value })}
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="h-10 font-mono text-base md:text-sm"
            />
          </div>
        )}

        <label htmlFor={`${id}-text`} className="mb-2 block text-sm text-muted-foreground">
          {label}
        </label>
        <Textarea
          id={`${id}-text`}
          value={input.text}
          onChange={(event) => change({ text: event.target.value })}
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby={`${id}-hint`}
          className="field-sizing-fixed h-36 font-mono text-base wrap-anywhere md:text-sm"
        />
        <p id={`${id}-hint`} className="mt-2 text-sm text-muted-foreground">
          {hint && `${hint} `}
          <ExampleButton onClick={() => change({ text: mode.example, ...(extra && { extra: extra.example }) })}>Try an example</ExampleButton>
        </p>

        <div aria-live="polite" className="mt-8">
          {outcome && "error" in outcome && <Notice tone="danger">{outcome.error}</Notice>}
          {outcome && "result" in outcome && outcome.result.notice && (
            <Notice tone={outcome.result.notice.tone} title={outcome.result.notice.title}>
              {outcome.result.notice.text}
            </Notice>
          )}
        </div>
        {outcome && "result" in outcome && <Results result={outcome.result} filename={filename} />}
        {about && <Footnote>{about}</Footnote>}
      </>
    );
  };
}

function Results({ result: { values = [], lists = [], data }, filename }: { result: TextResult; filename?: string }) {
  return (
    <>
      {values.map(({ label, value }) => (
        <ResultSection key={label} title={label} action={<CopyButton value={value} what={label} />}>
          <pre className="border bg-popover p-3 font-mono text-sm leading-6 wrap-anywhere whitespace-pre-wrap">{value.slice(0, MAX_SHOWN)}</pre>
          {value.length > MAX_SHOWN && (
            <p className="mt-2 text-sm text-muted-foreground">Only the start is shown. Copy gives you all {value.length.toLocaleString("en-US")} characters.</p>
          )}
        </ResultSection>
      ))}
      {lists.map(({ title, what, items }) => (
        <ResultSection key={title} title={title}>
          <RowList what={what} items={items.slice(0, MAX_ROWS)} />
          {items.length > MAX_ROWS && (
            <p className="mt-2 text-sm text-muted-foreground">
              The first {MAX_ROWS} of {items.length.toLocaleString("en-US")} are shown.{data !== undefined && " The JSON file has all of them."}
            </p>
          )}
        </ResultSection>
      ))}
      {data !== undefined && filename && (
        <div className="mt-6">
          <ExportJsonButton data={data} filename={`${filename}.json`} />
        </div>
      )}
    </>
  );
}
