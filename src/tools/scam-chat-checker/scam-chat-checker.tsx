"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { ExportJsonButton } from "@/components/export-json-button";
import { ExampleButton, ExternalLink, Footnote, ResultSection } from "@/components/result";
import { SignList } from "@/components/sign-list";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { VerdictAura, VerdictRegion } from "@/components/verdict-aura";
import { judgeSigns } from "@/lib/signs";
import { toolHref } from "@/tools/registry";
import { EXAMPLE } from "./example";
import { checkChat, type ChatResult } from "./rules";

const MAX_TEXT = 50_000;
const ADVICE = {
  high: "Do not click, install, pay or send anything. Call the person or company on a number you already had, not one from the message.",
  medium: "Something needs an explanation. Check with the sender through another channel before you do what is asked.",
  low: "Stay careful when it asks for money or data. This does not prove the message is honest.",
};

export function ScamChatChecker() {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<ChatResult | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  function change(next: string) {
    setText(next);
    setError("");
    // A rating must never stand next to a message it does not belong to.
    setResult(null);
  }

  function check(message: string) {
    change(message);
    if (!message.trim()) setError("Paste the message first.");
    else if (message.length > MAX_TEXT) setError("This text is too long. Paste only the part that worries you, up to 50,000 characters.");
    else return setResult(checkChat(message));
    field.current?.focus();
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    check(text);
  }

  return (
    <>
      {/* The field has no name, so a form sent before the page is ready cannot put it in the address. */}
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="message" className="mb-2 block text-sm text-muted-foreground">
          Message or chat
        </label>
        <Textarea
          ref={field}
          id="message"
          value={text}
          onChange={(event) => change(event.target.value)}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby="message-hint"
          className="field-sizing-fixed h-44 text-base wrap-anywhere md:text-sm"
        />
        <div id="message-hint" className="mt-2 text-sm text-muted-foreground">
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          In Indonesian or English. <ExampleButton onClick={() => check(EXAMPLE)}>Try an example</ExampleButton>
        </div>
        <Button type="submit" className="mt-4 h-11 px-4">
          Check message
        </Button>
      </form>

      <VerdictRegion>{result && <VerdictAura {...judgeSigns(result.signs, ADVICE)} />}</VerdictRegion>
      {result && (
        <>
          <SignList signs={result.signs} />
          {result.links.length > 0 && (
            <ResultSection title="Look at the links">
              <ul className="divide-y border-y text-sm leading-6">
                {result.links.map((link) => (
                  <li key={link} className="py-2">
                    <p className="font-mono wrap-anywhere">{link}</p>
                    <p className="flex flex-wrap gap-x-4">
                      {[["Where does it lead", "short-link-expander"], ["Open it remotely", "url-scanner"]].map(([label, slug]) => (
                        <Link key={slug} href={toolHref(slug, link)} className="underline underline-offset-4">
                          {label}
                          <span className="sr-only">: {link}</span>
                        </Link>
                      ))}
                    </p>
                  </li>
                ))}
              </ul>
            </ResultSection>
          )}
          <ResultSection title="Did you already pay or share a code?">
            <p className="text-sm leading-6 text-muted-foreground">
              Call your bank at once. Then report it to the <ExternalLink href="https://iasc.ojk.go.id/">Indonesia Anti-Scam Centre of the OJK</ExternalLink>, which asks banks to hold the money. The sooner, the better the chance to get it back.
            </p>
          </ResultSection>
          <div className="mt-6">
            <ExportJsonButton data={result} filename="telisik-scam-chat.json" />
          </div>
          <Footnote>This goes by fixed rules, which miss new tricks and sometimes flag honest messages. You decide.</Footnote>
        </>
      )}
    </>
  );
}
