"use client";

import { useEffect, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { ExampleButton, Notice, ResultSection, RowList, ValueList } from "@/components/result";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputError, type TextResult } from "@/lib/text-tool";
import { makeUuids, MAX_COUNT, readUuid, type Version } from "./uuid";

const VERSIONS: { version: Version; label: string }[] = [
  { version: 4, label: "Version 4, random" },
  { version: 7, label: "Version 7, sorts by time" },
];
const EXAMPLE = "017f22e2-79b0-7cc3-98c4-dc0c0c07398f";

export function UuidGenerator() {
  return (
    <>
      <Generator />
      <Reader />
    </>
  );
}

function Generator() {
  const [version, setVersion] = useState<Version>(4);
  const [count, setCount] = useState("1");
  // Empty until the page runs in the browser, so that nobody gets a UUID made on the server.
  const [uuids, setUuids] = useState<string[]>([]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setUuids(makeUuids(4, 1)));
    return () => cancelAnimationFrame(frame);
  }, []);

  function generate(next: Version) {
    const wanted = Math.min(Math.max(Math.floor(Number(count)) || 1, 1), MAX_COUNT);
    setVersion(next);
    setCount(String(wanted));
    setUuids(makeUuids(next, wanted));
  }

  return (
    <>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          generate(version);
        }}
      >
        <fieldset className="mb-4">
          <legend className="mb-1 text-sm text-muted-foreground">Kind</legend>
          <div className="flex flex-wrap gap-x-6">
            {VERSIONS.map((item) => (
              <label key={item.version} className="flex min-h-9 items-center gap-2 text-sm">
                <input type="radio" name="uuid-version" checked={version === item.version} onChange={() => generate(item.version)} className="size-4 accent-primary" />
                {item.label}
              </label>
            ))}
          </div>
        </fieldset>
        <label htmlFor="uuid-count" className="mb-2 block text-sm text-muted-foreground">
          How many, up to {MAX_COUNT}
        </label>
        <div className="flex gap-2">
          <Input id="uuid-count" type="number" min={1} max={MAX_COUNT} value={count} onChange={(event) => setCount(event.target.value)} className="h-11 w-28 font-mono text-base md:text-base" />
          <Button type="submit" className="h-11 px-4">
            Generate
          </Button>
        </div>
      </form>
      {uuids.length > 0 && (
        <ResultSection title={uuids.length === 1 ? "UUID" : "UUIDs"} action={uuids.length > 1 && <CopyButton value={uuids.join("\n")} what="all UUIDs" />}>
          <RowList what="UUID" items={uuids.map((value) => ({ value }))} />
        </ResultSection>
      )}
    </>
  );
}

function read(text: string): TextResult | { error: string } | null {
  if (!text.trim()) return null;
  try {
    return readUuid(text);
  } catch (error) {
    if (error instanceof InputError) return { error: error.message };
    throw error;
  }
}

function Reader() {
  const [text, setText] = useState("");
  const result = read(text);
  return (
    <section className="mt-12">
      <h2 className="mb-3 font-semibold">Read a UUID</h2>
      <label htmlFor="uuid-input" className="mb-2 block text-sm text-muted-foreground">
        UUID
      </label>
      <Input id="uuid-input" value={text} onChange={(event) => setText(event.target.value)} autoCapitalize="none" autoComplete="off" spellCheck={false} aria-describedby="uuid-hint" className="h-11 font-mono text-base md:text-sm" />
      <p id="uuid-hint" className="mt-2 text-sm text-muted-foreground">
        <ExampleButton onClick={() => setText(EXAMPLE)}>Try an example</ExampleButton>
      </p>
      <div aria-live="polite" className="mt-4">
        {result && "error" in result && <Notice tone="danger">{result.error}</Notice>}
        {result && "rows" in result && <ValueList items={result.rows!} />}
      </div>
    </section>
  );
}
