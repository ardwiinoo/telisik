"use client";

import { useRef, useState, type FormEvent } from "react";
import { ExportJsonButton } from "@/components/export-json-button";
import { ExampleButton, ExternalLink, Footnote, Notice, ResultSection, ValueList } from "@/components/result";
import { SignList } from "@/components/sign-list";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { VerdictAura, VerdictRegion } from "@/components/verdict-aura";
import { bareForm, formatMobile, localForm, parseMobile } from "@/lib/phone";
import type { Sign } from "@/lib/signs";
import { checkChat } from "@/tools/scam-chat-checker/rules";
import { EXAMPLE } from "./example";
import { judge } from "./judge";
import { CHECKED_ON, SITES } from "./official-sites";

const MAX_TEXT = 50_000;
type Result = { number: string; /** Null without a message. */ signs: Sign[] | null };
type Errors = { number?: string; message?: string };

export function ScamNumberChecker() {
  const [number, setNumber] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [result, setResult] = useState<Result | null>(null);
  const numberField = useRef<HTMLInputElement>(null);
  const messageField = useRef<HTMLTextAreaElement>(null);

  function clear() {
    setErrors({});
    // A rating must never stand next to a number or message it does not belong to.
    setResult(null);
  }

  function check(phone: string, text: string) {
    clear();
    setNumber(phone);
    setMessage(text);
    const parsed = parseMobile(phone);
    if (parsed.error !== undefined) {
      setErrors({ number: parsed.error });
      return numberField.current?.focus();
    }
    if (text.length > MAX_TEXT) {
      setErrors({ message: "This text is too long. Paste only the part that worries you, up to 50,000 characters." });
      return messageField.current?.focus();
    }
    setResult({ number: parsed.number, signs: text.trim() ? checkChat(text).signs : null });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    check(number, message);
  }

  return (
    <>
      {/* The fields have no name, so a form sent before the page is ready cannot put them in the address. */}
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="phone" className="mb-2 block text-sm text-muted-foreground">
          Mobile number
        </label>
        <Input
          ref={numberField}
          id="phone"
          type="tel"
          value={number}
          onChange={(event) => {
            setNumber(event.target.value);
            clear();
          }}
          autoComplete="off"
          aria-invalid={Boolean(errors.number)}
          aria-describedby="phone-hint"
          className="h-11 max-w-sm font-mono text-base md:text-base"
        />
        <div id="phone-hint" className="mt-2 text-sm text-muted-foreground">
          {errors.number && (
            <p role="alert" className="text-destructive">
              {errors.number}
            </p>
          )}
          With 08, 62 or +62. <ExampleButton onClick={() => check(EXAMPLE.number, EXAMPLE.message)}>Try a made-up example</ExampleButton>
        </div>

        <label htmlFor="message" className="mt-5 mb-2 block text-sm text-muted-foreground">
          Message from this number, if you have one
        </label>
        <Textarea
          ref={messageField}
          id="message"
          value={message}
          onChange={(event) => {
            setMessage(event.target.value);
            clear();
          }}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "message-error" : undefined}
          className="field-sizing-fixed h-36 text-base wrap-anywhere md:text-sm"
        />
        {errors.message && (
          <p id="message-error" role="alert" className="mt-1 text-sm text-destructive">
            {errors.message}
          </p>
        )}
        <Button type="submit" className="mt-4 h-11 px-4">
          Check number
        </Button>
      </form>

      <VerdictRegion>{result && <VerdictAura {...judge(result.signs)} />}</VerdictRegion>
      {result && <Results {...result} />}
    </>
  );
}

function Results({ number, signs }: Result) {
  return (
    <>
      {signs && <SignList signs={signs} />}
      <ResultSection title="The number" action={<ExportJsonButton data={{ number, signs }} filename="telisik-scam-number.json" />}>
        <ValueList
          items={[
            { label: "International", value: formatMobile(number) },
            { label: "In Indonesia", value: localForm(number) },
            { label: "For aduannomor.id", value: bareForm(number) },
          ]}
        />
        <p className="mt-3 text-sm text-muted-foreground">Telisik does not show who owns a number. Names in contact apps are typed in by others and prove nothing.</p>
      </ResultSection>

      <ResultSection title="Look it up and report it">
        <Notice title="No report does not mean safe">Scammers change numbers often, and a new one has no reports yet.</Notice>
        <ul className="mt-4 divide-y border-y">
          {SITES.map(({ name, use, links: [main, other] }) => (
            <li key={name} className="py-4">
              <h3 className="font-mono font-medium">{name}</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{use}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                <a href={main.href} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", className: "h-11 px-4" })}>
                  {main.label}
                  <span className="sr-only"> on {name} (opens in a new tab)</span>
                </a>
                {other && <ExternalLink href={other.href}>{other.label}</ExternalLink>}
              </div>
            </li>
          ))}
        </ul>
      </ResultSection>
      <Footnote>
        Telisik sends the number to none of these sites, so copy it from above. They were checked on {CHECKED_ON}. The message is judged by fixed rules, which miss new tricks and sometimes flag honest messages. You decide.
      </Footnote>
    </>
  );
}
