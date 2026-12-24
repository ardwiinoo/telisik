"use client";

import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { CopyButton } from "@/components/copy-button";
import { ExportJsonButton } from "@/components/export-json-button";
import { ExampleButton, Footnote, Notice, ResultSection, RowList, ValueList } from "@/components/result";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { VerdictAura, VerdictRegion } from "@/components/verdict-aura";
import { InputError, type TextResult } from "@/lib/text-tool";

const MAX_INPUT = 1_000_000;
/** More than this slows the page down. Copying and exporting still give everything. */
const MAX_SHOWN = 20_000;
const MAX_ROWS = 200;
const MAX_LINES = 2_000;

type Mode<Id extends string> = { id: Id; label: string; example: string };
type Extra = { label: string; example: string; multiline?: boolean };
type Options<Id extends string> = {
  /** Name of the input field. */
  label: string;
  /** Ways to convert the input, the default one first. A tool with one way needs one mode. */
  modes: readonly [Mode<Id>, ...Mode<Id>[]];
  /** Name of the group of modes. */
  modesLabel?: string;
  /** A second input, such as a key. A function when it depends on the mode. */
  extra?: Extra | ((mode: Id) => Extra | null);
  /** Shows the second input after the first one instead of before it. */
  extraLast?: boolean;
  /** For input that is never longer than a line. */
  singleLine?: boolean;
  /** Fills in something from this device, such as the current time. */
  own?: { label: string; get: () => string };
  /** Text of the button. With it, a slow tool runs only when asked. Without it, the tool runs on every change. */
  button?: string;
  /** Lower than the usual limit for tools that need more time per character. */
  maxInput?: number;
  hint?: string;
  /** Small print under the result: what the tool does not do. */
  about?: string;
  /** Name of the exported file, without extension. */
  filename?: string;
  /** Throws InputError when the input cannot be converted. */
  run: (text: string, options: { mode: Id; extra: string }) => TextResult | Promise<TextResult>;
};
type Outcome = { result: TextResult } | { error: string } | null;

/** Makes the page of a tool that turns text into something else, in the browser. */
export function textTool<Id extends string>(options: Options<Id>) {
  const { label, modes, modesLabel = "Direction", extraLast = false, singleLine = false, own, button, maxInput = MAX_INPUT, hint, about, filename, run } = options;
  const extraFor = (mode: Id) => (typeof options.extra === "function" ? options.extra(mode) : (options.extra ?? null));

  async function convert({ text, ...rest }: { text: string; extra: string; mode: Id }): Promise<Outcome> {
    if (!text) return button ? { error: `Fill in "${label}" first.` } : null;
    if (Math.max(text.length, rest.extra.length) > maxInput)
      return { error: `This text is too long. The limit is ${maxInput === MAX_INPUT ? "1 million" : maxInput.toLocaleString("en-US")} characters, so convert it in parts.` };
    try {
      return { result: await run(text, rest) };
    } catch (error) {
      return { error: error instanceof InputError ? error.message : "This text could not be converted. Check it, then try again." };
    }
  }

  return function TextTool() {
    const id = useId();
    const [input, setInput] = useState({ text: "", extra: "", mode: modes[0].id });
    const [outcome, setOutcome] = useState<Outcome>(null);
    const [isRunning, setIsRunning] = useState(false);
    const turn = useRef(0);

    async function start(next: typeof input) {
      const current = ++turn.current;
      if (button) setIsRunning(true);
      const done = await convert(next);
      // Some conversions take a moment. An older answer must not replace a newer one.
      if (current !== turn.current) return;
      setOutcome(done);
      setIsRunning(false);
    }

    function change(part: Partial<typeof input>, runNow = !button) {
      const next = { ...input, ...part };
      setInput(next);
      if (runNow) return void start(next);
      turn.current++;
      setOutcome(null);
      setIsRunning(false);
    }

    function changeMode(mode: Id) {
      // A second input that means something else in the other mode must not carry over.
      const isSame = extraFor(mode)?.label === extraFor(input.mode)?.label;
      change({ mode, ...(!isSame && { extra: "" }) });
    }

    function onSubmit(event: FormEvent) {
      event.preventDefault();
      if (button) void start(input);
    }

    const notice = !isRunning && outcome && "result" in outcome ? outcome.result.notice : undefined;
    const mode = modes.find((item) => item.id === input.mode)!;
    const extra = extraFor(input.mode);
    const field = { autoCapitalize: "none", autoComplete: "off", autoCorrect: "off", spellCheck: false };
    const area = "field-sizing-fixed h-36 font-mono text-base wrap-anywhere md:text-sm";

    const extraField = extra && (
      <div className={extraLast ? "mt-4" : "mb-4"}>
        <label htmlFor={`${id}-extra`} className="mb-2 block text-sm text-muted-foreground">
          {extra.label}
        </label>
        {extra.multiline ? (
          <Textarea id={`${id}-extra`} value={input.extra} onChange={(event) => change({ extra: event.target.value })} {...field} className={area} />
        ) : (
          <Input id={`${id}-extra`} value={input.extra} onChange={(event) => change({ extra: event.target.value })} {...field} className="h-10 font-mono text-base md:text-sm" />
        )}
      </div>
    );

    return (
      <>
        {/* The fields have no name, so a form sent before the page is ready cannot put them in the address. */}
        <form onSubmit={onSubmit}>
          {modes.length > 1 && (
            <fieldset className="mb-4">
              <legend className="mb-1 text-sm text-muted-foreground">{modesLabel}</legend>
              <div className="flex flex-wrap gap-x-6">
                {modes.map((item) => (
                  <label key={item.id} className="flex min-h-9 items-center gap-2 text-sm">
                    <input
                      type="radio"
                      // Groups the options for the arrow keys.
                      name={`${id}-mode`}
                      checked={input.mode === item.id}
                      onChange={() => changeMode(item.id)}
                      className="size-4 accent-primary"
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {!extraLast && extraField}
          <label htmlFor={`${id}-text`} className="mb-2 block text-sm text-muted-foreground">
            {label}
          </label>
          {singleLine ? (
            <Input id={`${id}-text`} value={input.text} onChange={(event) => change({ text: event.target.value })} {...field} aria-describedby={`${id}-hint`} className="h-11 font-mono text-base md:text-base" />
          ) : (
            <Textarea id={`${id}-text`} value={input.text} onChange={(event) => change({ text: event.target.value })} {...field} aria-describedby={`${id}-hint`} className={area} />
          )}
          {extraLast && extraField}
          <p id={`${id}-hint`} className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {hint && <span>{hint}</span>}
            <ExampleButton onClick={() => change({ text: mode.example, ...(extra && { extra: extra.example }) }, true)}>Try an example</ExampleButton>
            {own && <ExampleButton onClick={() => change({ text: own.get() }, true)}>{own.label}</ExampleButton>}
          </p>
          {button && (
            <Button type="submit" className="mt-4 h-11 px-4">
              {button}
            </Button>
          )}
        </form>

        <div aria-live="polite" className="mt-8">
          {isRunning && <p className="text-sm text-muted-foreground">Working. This takes a moment on purpose.</p>}
          {!isRunning && outcome && "error" in outcome && <Notice tone="danger">{outcome.error}</Notice>}
          {notice && notice.level === undefined && (
            <Notice tone={notice.tone} title={notice.title}>
              {notice.text}
            </Notice>
          )}
        </div>
        <VerdictRegion>{notice?.level && <VerdictAura {...notice} />}</VerdictRegion>
        {!isRunning && outcome && "result" in outcome && <Results result={outcome.result} filename={filename} />}
        {about && <Footnote>{about}</Footnote>}
      </>
    );
  };
}

function Results({ result: { values = [], rows = [], lines = [], lists = [], data }, filename }: { result: TextResult; filename?: string }) {
  return (
    <>
      {rows.length > 0 && (
        <section className="mt-6">
          <h2 className="sr-only">Result</h2>
          <ValueList items={rows} />
        </section>
      )}
      {values.map(({ label, value }) => (
        <ResultSection key={label} title={label} action={<CopyButton value={value} what={label} />}>
          <pre className="border bg-popover p-3 font-mono text-sm leading-6 wrap-anywhere whitespace-pre-wrap">{value.slice(0, MAX_SHOWN)}</pre>
          {value.length > MAX_SHOWN && <More>Only the start is shown. Copy gives you all {value.length.toLocaleString("en-US")} characters.</More>}
        </ResultSection>
      ))}
      {lines.length > 0 && <Difference lines={lines} />}
      {lists.map(({ title, what, items }) => (
        <ResultSection key={title} title={title}>
          <RowList what={what} items={items.slice(0, MAX_ROWS)} />
          {items.length > MAX_ROWS && (
            <More>
              The first {MAX_ROWS} of {items.length.toLocaleString("en-US")} are shown.{data !== undefined && " The JSON file has all of them."}
            </More>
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

const More = ({ children }: { children: ReactNode }) => <p className="mt-2 text-sm text-muted-foreground">{children}</p>;

const MARKS = {
  same: { mark: " ", name: "", style: "text-muted-foreground" },
  added: { mark: "+", name: "Added: ", style: "border-l-2 border-primary bg-primary/10" },
  removed: { mark: "-", name: "Removed: ", style: "border-l-2 border-destructive bg-destructive/10" },
  skipped: { mark: " ", name: "", style: "text-muted-foreground italic" },
};

function Difference({ lines }: { lines: NonNullable<TextResult["lines"]> }) {
  const text = lines.map(({ kind, text }) => `${MARKS[kind].mark} ${text}`).join("\n");
  return (
    <ResultSection title="Differences" action={<CopyButton value={text} what="differences" />}>
      <ol className="border bg-popover py-2 font-mono text-sm leading-6">
        {lines.slice(0, MAX_LINES).map(({ kind, text }, index) => (
          <li key={index} className={`flex gap-2 border-l-2 border-transparent px-2 ${MARKS[kind].style}`}>
            <span aria-hidden className="w-3 shrink-0 select-none">
              {MARKS[kind].mark}
            </span>
            <span className="min-w-0 wrap-anywhere whitespace-pre-wrap">
              <span className="sr-only">{MARKS[kind].name}</span>
              {text || " "}
            </span>
          </li>
        ))}
      </ol>
      {lines.length > MAX_LINES && <More>Only the first {MAX_LINES.toLocaleString("en-US")} lines are shown. Copy gives you all of them.</More>}
    </ResultSection>
  );
}
