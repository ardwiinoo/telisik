"use client";

import { useEffect, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { Field } from "@/components/form";
import { ExampleButton, Footnote, ResultSection, ValueList } from "@/components/result";
import { InputError } from "@/lib/text-tool";
import { codeAt, readKey, secondsLeft, type Key } from "./totp";

const EXAMPLE = "otpauth://totp/Contoh:budi@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Contoh";

export function TotpCodes() {
  const [text, setText] = useState("");
  let key: Key | null = null;
  let error: string | undefined;
  if (text.trim()) {
    try {
      key = readKey(text);
    } catch (problem) {
      error = problem instanceof InputError ? problem.message : "This key cannot be read. Copy it again.";
    }
  }

  return (
    <>
      <Field
        label="Key or otpauth address"
        value={text}
        onChange={setText}
        error={error}
        hint={
          <p>
            The key stays in your browser and is gone when you close the page. <ExampleButton onClick={() => setText(EXAMPLE)}>Try an example</ExampleButton>
          </p>
        }
      />
      {key && <Codes key={text} secretKey={key} />}
      <Footnote>
        Codes depend on the clock of your device. If a site refuses them, set the clock to automatic. Do not keep the key here: put it in an authenticator app. Anyone who has it can make your codes.
      </Footnote>
    </>
  );
}

function Codes({ secretKey: key }: { secretKey: Key }) {
  const [now, setNow] = useState<{ code: string; next: string; left: number } | null>(null);

  // The parent makes a new key object on every render, but a new component for every new text.
  const [fixed] = useState(key);
  useEffect(() => {
    let isActive = true;
    async function update() {
      const time = Date.now();
      const [code, next] = await Promise.all([codeAt(fixed, time), codeAt(fixed, time + fixed.period * 1_000)]);
      if (isActive) setNow({ code, next, left: secondsLeft(fixed.period, time) });
    }
    void update();
    const timer = setInterval(() => void update(), 1_000);
    return () => {
      isActive = false;
      clearInterval(timer);
    };
  }, [fixed]);

  if (!now) return null;
  const { code, next, left } = now;
  return (
    <>
      <div className="mt-8 border bg-popover p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <output aria-label="Current code" className="font-mono text-3xl tracking-widest">
            {code}
          </output>
          <CopyButton value={code} what="code" />
          <span className="ml-auto text-sm text-muted-foreground" aria-hidden>
            {left} s left
          </span>
        </div>
        <progress aria-label="Time left for this code" value={left} max={fixed.period} className="mt-3 block h-1 w-full appearance-none [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary" />
        <p className="mt-3 text-sm text-muted-foreground">
          Next: <span className="font-mono">{next}</span>
        </p>
      </div>
      <ResultSection title="About this key">
        <ValueList
          items={[
            ...(fixed.label ? [{ label: "Account", value: fixed.label }] : []),
            { label: "Changes every", value: `${fixed.period} seconds` },
            { label: "Digits", value: String(fixed.digits) },
            { label: "Algorithm", value: fixed.hash },
          ]}
        />
      </ResultSection>
    </>
  );
}
