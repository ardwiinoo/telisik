"use client";

import { domAnimation, LazyMotion, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ExportJsonButton } from "@/components/export-json-button";
import { Notice } from "@/components/result";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { VerdictAura, VerdictRegion } from "@/components/verdict-aura";
import { callTool } from "@/lib/call-tool";
import { ToolError } from "@/lib/tool-error";
import { failedCheck, type Judgement } from "@/lib/verdict";

type RunState<Result> =
  | { status: "idle" }
  | { status: "loading"; value: string }
  | { status: "failed"; value: string; code: string; message: string }
  | { status: "done"; value: string; result: Result; turn: number };
type Run<Result> = (value: string, signal: AbortSignal) => Promise<Result>;

/** Runs one lookup at a time. A new one cancels the one before it. */
export function useToolRun<Result>(run: Run<Result>) {
  const [state, setState] = useState<RunState<Result>>({ status: "idle" });
  const running = useRef<AbortController>(null);
  const turn = useRef(0);
  const latestRun = useRef(run);
  useEffect(() => void (latestRun.current = run));
  useEffect(() => () => running.current?.abort(), []);

  const start = useCallback(async (value: string) => {
    running.current?.abort();
    const { signal } = (running.current = new AbortController());
    setState({ status: "loading", value });
    try {
      const result = await latestRun.current(value, signal);
      if (!signal.aborted) setState({ status: "done", value, result, turn: ++turn.current });
    } catch (error) {
      if (signal.aborted) return;
      const known = error instanceof ToolError ? error : new ToolError(0, "unknown", "Something went wrong. Try again.");
      setState({ status: "failed", value, code: known.code, message: known.message });
    }
  }, []);
  const reset = useCallback(() => {
    running.current?.abort();
    setState({ status: "idle" });
  }, []);
  return { state, start, reset };
}

type OutputProps<Result> = {
  state: RunState<Result>;
  onRetry: (value: string) => void;
  /** What screen readers hear while waiting, before the value. */
  verb?: string;
  /** Labels of the rows shown while waiting. */
  skeleton?: readonly string[];
  /** Shown above the skeleton for lookups that take long. */
  waiting?: ReactNode;
  /** For tools that judge a risk. Null when a result has nothing to judge. */
  judge?: (result: Result) => Judgement | null;
  title: (result: Result) => string;
  /** Leave out the file name when there is nothing worth exporting. */
  filename: (result: Result) => string | null;
  /** What the file holds, when that is not the whole result. */
  exported?: (result: Result) => unknown;
  children: (result: Result) => ReactNode;
};

export function ToolOutput<Result>({ state, onRetry, verb = "Checking", skeleton = ["", "", ""], waiting, judge, title, filename, exported = (result) => result, children }: OutputProps<Result>) {
  const file = state.status === "done" && filename(state.result);
  const verdict = state.status === "done" ? judge?.(state.result) : null;
  const retry = state.status === "failed" && state.code !== "not_configured" && (
    <Button variant="outline" className="mt-3" onClick={() => onRetry(state.value)}>
      Try again
    </Button>
  );
  return (
    <>
      <p role="status" className="sr-only">
        {state.status === "loading" && !judge && `${verb} ${state.value}`}
        {state.status === "done" && !verdict && `Results for ${title(state.result)} are ready`}
      </p>
      {judge && (
        <VerdictRegion>
          {/* One key, so that the same light goes from one state to the next. */}
          {state.status === "loading" && <VerdictAura key="aura" loading={`${verb} ${state.value}`} waiting={waiting} />}
          {state.status === "failed" && (
            <VerdictAura key="aura" {...failedCheck(state.message)}>
              {retry}
            </VerdictAura>
          )}
          {verdict && <VerdictAura key="aura" {...verdict} />}
        </VerdictRegion>
      )}
      <div className="mt-8">
        {state.status === "loading" && !judge && (
          <>
            {waiting && <p className="mb-3 text-sm text-muted-foreground">{waiting}</p>}
            <div aria-hidden className="divide-y border-y" data-testid="skeleton">
              {skeleton.map((label, index) => (
                <div key={index} className={`grid items-center py-3 ${label && "grid-cols-[4rem_1fr]"}`}>
                  {label && <span className="font-mono text-sm text-muted-foreground">{label}</span>}
                  <Skeleton className="h-5 w-3/5" />
                </div>
              ))}
            </div>
          </>
        )}
        {state.status === "failed" && !judge && (
          <Notice tone="danger" role="alert">
            <p>{state.message}</p>
            {retry}
          </Notice>
        )}
        {state.status === "done" && (
          <Appear key={state.turn}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="min-w-0 font-mono font-medium wrap-anywhere">{title(state.result)}</h2>
              {file && <ExportJsonButton data={exported(state.result)} filename={file} />}
            </div>
            {children(state.result)}
          </Appear>
        )}
      </div>
    </>
  );
}

function Appear({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  return (
    <LazyMotion features={domAnimation} strict>
      <m.div
        initial={reducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
      >
        {children}
      </m.div>
    </LazyMotion>
  );
}

type ServerToolProps<Result> = Omit<OutputProps<Result>, "state" | "onRetry"> & {
  slug: string;
  /** Name of the input in the request body. */
  field: string;
  label: string;
  button: string;
  example: string;
  /** The same check the server does, so mistakes are explained without a request. */
  parse: (text: string) => string | null;
  invalid: string;
  hint?: ReactNode;
  /** Off when the user has to read something before the input is sent. */
  runFromAddress?: boolean;
  run?: Run<Result>;
  /** A second input. Its name is also used in the address. */
  second?: { field: string; label: string; initial?: string; choices?: readonly string[] };
};

/** Page of a tool with one text field whose answer comes from the server. */
export function ServerTool<Result>({
  slug, field, label, button, example, parse, invalid, hint, runFromAddress = true, run, second, ...output
}: ServerToolProps<Result>) {
  const [text, setText] = useState("");
  const [isInvalid, setIsInvalid] = useState(false);
  const [secondText, setSecondText] = useState(second?.initial ?? "");
  // What was last submitted. The state above can already hold something newer.
  const secondValue = useRef("");
  const secondField = second?.field;
  const { state, start, reset } = useToolRun<Result>(
    run ?? ((value, signal) => callTool<Result>(slug, { [field]: value, ...(secondField && { [secondField]: secondValue.current }) }, signal)),
  );

  const choices = second?.choices;
  const initial = second?.initial ?? "";

  const submit = useCallback(
    (input: string, other: string) => {
      setText(input);
      const value = parse(input);
      setIsInvalid(!value);
      if (!value) return reset();
      // Keeps the address shareable. The fragment is never sent to the server.
      history.replaceState(null, "", `#q=${encodeURIComponent(value)}${secondField && other ? `&${secondField}=${encodeURIComponent(other)}` : ""}`);
      secondValue.current = other;
      void start(value);
    },
    [parse, start, reset, secondField],
  );

  useEffect(() => {
    function readAddress() {
      const values = new URLSearchParams(location.hash.slice(1));
      const input = values.get("q");
      if (!input) return;
      const given = secondField ? values.get(secondField) : null;
      const other = given !== null && (!choices || choices.includes(given)) ? given : initial;
      setSecondText(other);
      if (runFromAddress) submit(input, other);
      else setText(input);
    }
    readAddress();
    window.addEventListener("hashchange", readAddress);
    return () => window.removeEventListener("hashchange", readAddress);
  }, [submit, runFromAddress, secondField, choices, initial]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    submit(text, secondText.trim());
  }

  return (
    <>
      {/* The field has no name, so a form sent before the page is ready cannot put it in the address. */}
      <form onSubmit={onSubmit} noValidate>
        {second && (
          <div className="mb-4">
            <label htmlFor="tool-second" className="mb-2 block text-sm text-muted-foreground">
              {second.label}
            </label>
            {second.choices ? (
              <select
                id="tool-second"
                value={secondText}
                onChange={(event) => setSecondText(event.target.value)}
                className="h-11 rounded-md border border-input bg-background px-3 font-mono text-base"
              >
                {second.choices.map((choice) => (
                  <option key={choice}>{choice}</option>
                ))}
              </select>
            ) : (
              <Input
                id="tool-second"
                value={secondText}
                onChange={(event) => setSecondText(event.target.value)}
                autoCapitalize="none"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="h-11 font-mono text-base md:text-base"
              />
            )}
          </div>
        )}
        <label htmlFor="tool-input" className="mb-2 block text-sm text-muted-foreground">
          {label}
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
            {button}
          </Button>
        </div>
        <div id="tool-hint" className="mt-2 text-sm text-muted-foreground">
          {isInvalid && (
            <span role="alert" className="block text-destructive">
              {invalid}
            </span>
          )}
          {hint && <p className="mb-1">{hint}</p>}
          Try{" "}
          <button
            type="button"
            onClick={() => submit(example, secondText.trim())}
            className="font-mono text-foreground underline underline-offset-4 wrap-anywhere"
          >
            {example}
          </button>
        </div>
      </form>
      <ToolOutput state={state} onRetry={(value) => submit(value, secondText.trim())} {...output} />
    </>
  );
}
