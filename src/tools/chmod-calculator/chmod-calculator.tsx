"use client";

import { useState } from "react";
import { ExampleButton, Notice, ValueList } from "@/components/result";
import { Input } from "@/components/ui/input";
import { InputError } from "@/lib/text-tool";
import { findWarning, parseMode, RIGHTS, SPECIAL, toOctal, toSymbolic, WHO } from "./mode";

export function ChmodCalculator() {
  const [text, setText] = useState("644");
  const [mode, setMode] = useState(0o644);
  const [error, setError] = useState("");

  function read(next: string) {
    setText(next);
    setError("");
    if (!next.trim()) return;
    try {
      setMode(parseMode(next));
    } catch (problem) {
      if (!(problem instanceof InputError)) throw problem;
      setError(problem.message);
    }
  }

  function toggle(bit: number) {
    const next = mode ^ bit;
    setMode(next);
    setText(toOctal(next));
    setError("");
  }

  const warning = findWarning(mode);
  const box = (bit: number, label: string) => <input type="checkbox" checked={Boolean(mode & bit)} onChange={() => toggle(bit)} aria-label={label} className="size-5 accent-primary" />;

  return (
    <>
      <label htmlFor="mode" className="mb-2 block text-sm text-muted-foreground">
        Mode
      </label>
      <Input id="mode" value={text} onChange={(event) => read(event.target.value)} autoCapitalize="none" autoComplete="off" spellCheck={false} aria-invalid={Boolean(error)} aria-describedby="mode-hint" className="h-11 font-mono text-base md:text-base" />
      <div id="mode-hint" className="mt-2 text-sm text-muted-foreground">
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        Such as 755, rwxr-xr-x or u=rwx,go=rx. <ExampleButton onClick={() => read("rwxr-xr-x")}>Try an example</ExampleButton>
      </div>

      <table className="mt-6 w-full max-w-md text-sm">
        <caption className="sr-only">Rights of the owner, the group and others</caption>
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <td />
            {RIGHTS.map(({ id, name }) => (
              <th key={id} scope="col" className="py-2 font-normal">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {WHO.map(({ id, name, shift }) => (
            <tr key={id} className="border-b">
              <th scope="row" className="py-2.5 text-left font-medium">
                {name}
              </th>
              {RIGHTS.map((right) => (
                <td key={right.id} className="py-2.5">
                  {box(right.bit << shift, `${name}: ${right.name}`)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <fieldset className="mt-4">
        <legend className="mb-1 text-sm text-muted-foreground">Special</legend>
        {SPECIAL.map(({ bit, name }) => (
          <label key={bit} className="flex min-h-9 items-center gap-2 text-sm">
            <input type="checkbox" checked={Boolean(mode & bit)} onChange={() => toggle(bit)} className="size-5 accent-primary" />
            {name}
          </label>
        ))}
      </fieldset>

      <div aria-live="polite" className="mt-6">
        {warning && (
          <Notice tone="danger" title={warning.title}>
            {warning.text}
          </Notice>
        )}
      </div>
      <section className="mt-6">
        <h2 className="sr-only">Result</h2>
        <ValueList
          items={[
            { label: "Octal", value: toOctal(mode) },
            { label: "Symbolic", value: toSymbolic(mode) },
            { label: "Command", value: `chmod ${toOctal(mode)} file` },
          ]}
        />
      </section>
    </>
  );
}
