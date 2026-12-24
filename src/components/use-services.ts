"use client";

import { useCallback, useEffect, useState } from "react";
import type { ServicesAnswer } from "@/lib/services";

const FRESH_MS = 30_000;
let shared: { at: number; answer: Promise<ServicesAnswer> } | null = null;

/** Parts of a page that ask at the same time share one request. */
function load(): Promise<ServicesAnswer> {
  if (shared && Date.now() - shared.at < FRESH_MS) return shared.answer;
  const answer = fetch("/api/services").then((response) => {
    if (!response.ok) throw new Error("unexpected answer");
    return response.json() as Promise<ServicesAnswer>;
  });
  shared = { at: Date.now(), answer };
  answer.catch(() => (shared = null));
  return answer;
}

export type Services = { status: "loading" } | { status: "failed" } | { status: "done"; answer: ServicesAnswer; /** When it arrived. */ at: number };

/** With `refreshMs` it asks again and again, but not while the page is hidden. */
export function useServices(refreshMs?: number): Services & { reload: () => void } {
  const [state, setState] = useState<Services>({ status: "loading" });
  const reload = useCallback(
    () =>
      void load().then(
        (answer) => setState({ status: "done", answer, at: Date.now() }),
        () => setState({ status: "failed" }),
      ),
    [],
  );
  useEffect(() => {
    reload();
    if (!refreshMs) return;
    const timer = setInterval(() => document.visibilityState === "visible" && reload(), refreshMs);
    return () => clearInterval(timer);
  }, [reload, refreshMs]);
  return { ...state, reload };
}
