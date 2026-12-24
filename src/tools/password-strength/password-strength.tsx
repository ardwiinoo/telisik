"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CheckBox } from "@/components/form";
import { ExampleButton, Footnote, ResultSection } from "@/components/result";
import { Input } from "@/components/ui/input";
import { VerdictAura, VerdictRegion } from "@/components/verdict-aura";
import { failedCheck } from "@/lib/verdict";
import { loadEstimator, type Strength } from "./estimate";

type Estimator = Awaited<ReturnType<typeof loadEstimator>>;

export function PasswordStrength() {
  const [password, setPassword] = useState("");
  const [isShown, setIsShown] = useState(false);
  const [state, setState] = useState<{ status: "idle" | "loading" | "failed" } | { status: "done"; strength: Strength }>({ status: "idle" });
  const estimator = useRef<Promise<Estimator>>(null);
  const turn = useRef(0);

  async function change(next: string) {
    const current = ++turn.current;
    setPassword(next);
    if (!next) return setState({ status: "idle" });
    if (!estimator.current) setState({ status: "loading" });
    try {
      const estimate = await (estimator.current ??= loadEstimator());
      if (current === turn.current) setState({ status: "done", strength: estimate(next) });
    } catch {
      estimator.current = null;
      if (current === turn.current) setState({ status: "failed" });
    }
  }

  return (
    <>
      <label htmlFor="password" className="mb-2 block text-sm text-muted-foreground">
        Password
      </label>
      {/* It has no name and no form, so the browser can neither send nor save it. */}
      <Input
        id="password"
        type={isShown ? "text" : "password"}
        value={password}
        onChange={(event) => void change(event.target.value)}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-describedby="password-hint"
        className="h-11 font-mono text-base md:text-base"
      />
      <div className="mt-1 flex flex-wrap items-center gap-x-6 text-sm text-muted-foreground">
        <CheckBox label="Show it" checked={isShown} onChange={setIsShown} />
        <p id="password-hint">
          It stays in your browser. <ExampleButton onClick={() => void change("Sayang2024!")}>Try an example</ExampleButton>
        </p>
      </div>

      <VerdictRegion>
        {state.status === "loading" && <VerdictAura key="aura" loading="Loading the word lists" />}
        {state.status === "failed" && <VerdictAura key="aura" {...failedCheck("The word lists could not be loaded. Check your connection, then type again.")} />}
        {state.status === "done" && <VerdictAura key="aura" {...state.strength.judgement} />}
      </VerdictRegion>
      {state.status === "done" && <Details strength={state.strength} isShown={isShown} />}
      <Footnote>
        An estimate. It knows nothing about you, so your own names and dates are weaker than shown. A strong password can still be known from a leak:{" "}
        <Link href="/tools/password-breach-check" className="text-foreground underline underline-offset-4">
          check that too
        </Link>
        .
      </Footnote>
    </>
  );
}

function Details({ strength: { times, parts, advice }, isShown }: { strength: Strength; isShown: boolean }) {
  return (
    <>
      <ResultSection title="Time to guess it">
        <dl className="divide-y border-y text-sm leading-7">
          {times.map(({ label, value }) => (
            <div key={label} className="py-1.5 sm:grid sm:grid-cols-[20rem_1fr] sm:gap-x-4">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-mono">{value}</dd>
            </div>
          ))}
        </dl>
      </ResultSection>
      {parts.length > 0 && (
        <ResultSection title="Easy to guess in it">
          <ul className="divide-y border-y text-sm leading-7">
            {parts.map(({ value, note }, index) => (
              <li key={index} className="flex flex-wrap justify-between gap-x-4 py-1.5">
                {/* Someone may be looking at the screen. */}
                <span className="font-mono wrap-anywhere">{isShown ? value : "•".repeat(value.length)}</span>
                <span className="text-muted-foreground">{isShown ? note : note.replace(/, for ".*?"/, "")}</span>
              </li>
            ))}
          </ul>
        </ResultSection>
      )}
      <ResultSection title="How to do better">
        <ul className="list-disc space-y-1 pl-5 text-sm leading-6">
          {advice.map((line) => (
            <li key={line}>{line}</li>
          ))}
          <li>
            Let a password manager make one, or use the{" "}
            <Link href="/tools/passphrase-generator" className="underline underline-offset-4">
              Passphrase Generator
            </Link>
            .
          </li>
        </ul>
      </ResultSection>
    </>
  );
}
