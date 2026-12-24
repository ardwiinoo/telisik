"use client";

import { textTool } from "@/components/text-tool";
import { plural } from "@/lib/format";
import { InputError, type TextResult } from "@/lib/text-tool";
import { MAX_MATCHES, type Answer, type Match } from "./match";

const TIME_LIMIT_MS = 2_000;
let running: { worker: Worker; stop: () => void } | null = null;

/** Runs away from the page, because a pattern can take forever and only a worker can be stopped. */
function match(pattern: string, text: string): Promise<Answer> {
  running?.stop();
  return new Promise((resolve) => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url));
    const finish = (answer: Answer) => {
      clearTimeout(timer);
      worker.terminate();
      if (running?.worker === worker) running = null;
      resolve(answer);
    };
    const timer = setTimeout(
      () => finish({ error: "This pattern took more than 2 seconds, so it was stopped. Repeats inside repeats, such as (a+)+, can take forever on some texts. Make the inner part more specific." }),
      TIME_LIMIT_MS,
    );
    running = { worker, stop: () => finish({ matches: [], isCut: false }) };
    worker.onmessage = ({ data }: MessageEvent<Answer>) => finish(data);
    worker.onerror = () => finish({ error: "The pattern could not be run. Reload the page, then try again." });
    worker.postMessage({ pattern, text });
  });
}

const describe = ({ position, groups }: Match) =>
  [`position ${position}`, ...groups.filter(({ value }) => value !== null).map(({ name, value }) => `${name}: ${value!.length > 80 ? `${value!.slice(0, 80)}…` : value}`)].join(", ");

async function test(text: string, pattern: string): Promise<TextResult> {
  if (!pattern) throw new InputError("Enter a pattern, such as \\d+ or /error/i.");
  const answer = await match(pattern, text);
  if ("error" in answer) throw new InputError(answer.error);
  const { matches, isCut } = answer;
  if (matches.length === 0) return { notice: { tone: "neutral", title: "No match" } };
  return {
    notice: { tone: "neutral", title: isCut ? `More than ${MAX_MATCHES.toLocaleString("en-US")} matches` : plural(matches.length, "match", "matches") },
    lists: [{ title: "Matches", what: "match", items: matches.map((item) => ({ value: item.text, note: `${item.text ? "" : "empty, "}${describe(item)}` })) }],
    data: matches,
  };
}

export const RegexTester = textTool({
  label: "Text to search",
  modes: [{ id: "match", label: "Match", example: "2026-12-24 login budi\n2026-12-25 logout sari\nno date here" }],
  extra: { label: "Pattern", example: "/(?<date>\\d{4}-\\d{2}-\\d{2}) (\\w+)/i" },
  hint: "Write flags after slashes, such as /error/i. All matches are shown.",
  about: "Uses the JavaScript rules of your browser. Other languages differ in details. Positions count from 0.",
  filename: "telisik-matches",
  run: (text, { extra }) => test(text, extra),
});
