"use client";

import { RefreshCwIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { CheckBox, Choice } from "@/components/form";
import { ExternalLink, Footnote, Notice } from "@/components/result";
import { Button } from "@/components/ui/button";
import { generatePassphrase, loadWords, MAX_WORDS, MIN_WORDS, SEPARATORS, SOURCES, strengthBits, type Language, type Options } from "./generate";

const LANGUAGES = [
  { id: "id", label: SOURCES.id.label },
  { id: "en", label: SOURCES.en.label },
] as const;

export function PassphraseGenerator() {
  const [language, setLanguage] = useState<Language>("id");
  const [options, setOptions] = useState<Options>({ words: 6, separator: "-", capitals: false, digit: false });
  // Empty until the page runs in the browser, so no passphrase is ever made on the server.
  const [made, setMade] = useState<{ text: string; bits: number } | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const turn = useRef(0);

  async function make(nextLanguage: Language, next: Options) {
    const current = ++turn.current;
    try {
      const list = await loadWords(nextLanguage);
      if (current !== turn.current) return;
      setMade({ text: generatePassphrase(list, next), bits: strengthBits(list.length, next) });
      setHasFailed(false);
    } catch {
      if (current === turn.current) setHasFailed(true);
    }
  }
  const first = useRef(() => make(language, options));
  useEffect(() => void first.current(), []);

  function change(part: Partial<Options>) {
    const next = { ...options, ...part };
    setOptions(next);
    void make(language, next);
  }

  return (
    <>
      <div className="border bg-popover p-4">
        <output aria-label="Generated passphrase" aria-live="polite" className="block min-h-14 font-mono text-lg leading-7 wrap-anywhere">
          {made?.text}
        </output>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button onClick={() => void make(language, options)}>
            <RefreshCwIcon aria-hidden />
            Generate
          </Button>
          <CopyButton value={made?.text ?? ""} what="passphrase" />
          {made && <span className="ml-auto text-sm text-muted-foreground">About {made.bits} bits</span>}
        </div>
      </div>
      {hasFailed && (
        <div className="mt-4">
          <Notice tone="danger" role="alert">
            The word list could not be loaded. Check your connection, then press Generate.
          </Notice>
        </div>
      )}

      <div className="mt-8 space-y-6">
        <div>
          <div className="flex justify-between text-sm">
            <label htmlFor="words">Words</label>
            <span className="font-mono">{options.words}</span>
          </div>
          <input id="words" type="range" min={MIN_WORDS} max={MAX_WORDS} value={options.words} onChange={(event) => change({ words: Number(event.target.value) })} className="mt-2 w-full accent-primary" />
        </div>
        <div className="flex flex-wrap gap-x-12 gap-y-4">
          <Choice
            legend="Language"
            options={LANGUAGES}
            value={language}
            onChange={(next) => {
              setLanguage(next);
              void make(next, options);
            }}
          />
          <Choice legend="Between the words" options={SEPARATORS} value={options.separator} onChange={(separator) => change({ separator })} />
          <div>
            <p className="mb-1 text-sm text-muted-foreground">When a site insists on it</p>
            <CheckBox label="Start words with a capital" checked={options.capitals} onChange={(capitals) => change({ capitals })} />
            <CheckBox label="Add a digit" checked={options.digit} onChange={(digit) => change({ digit })} />
          </div>
        </div>
      </div>
      <Footnote>
        Good for passwords you have to type and remember, such as the one of your password manager. Take the words as they come, because choosing nicer ones makes it weaker. Words by <ExternalLink href={SOURCES[language].href}>{SOURCES[language].credit}</ExternalLink>.
      </Footnote>
    </>
  );
}
