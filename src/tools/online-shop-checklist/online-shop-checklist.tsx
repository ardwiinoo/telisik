"use client";

import Link from "next/link";
import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { ExampleButton, ExternalLink, Footnote, Notice, ResultSection } from "@/components/result";
import { adviceFor, asText, CHECKED_ON, CHECKS, type Answer, type Check } from "./checks";

const EXAMPLE: [string, Answer][] = [["account", "fine"], ["platform", "wrong"], ["age", "wrong"], ["price", "wrong"], ["returns", "fine"]];
const CHOICES: { value: Answer; label: string }[] = [
  { value: "fine", label: "Fine" },
  { value: "wrong", label: "Something is wrong" },
];

export function OnlineShopChecklist() {
  const [answers, setAnswers] = useState<ReadonlyMap<string, Answer>>(new Map());
  const { tone, title, text } = adviceFor(answers);

  return (
    <>
      <div role="status">
        <Notice tone={tone} title={title}>
          {text}
        </Notice>
      </div>
      <div className="mt-6 mb-2 flex min-h-8 flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {answers.size} of {CHECKS.length} checked.{" "}
          <ExampleButton onClick={() => setAnswers(answers.size > 0 ? new Map() : new Map(EXAMPLE))}>{answers.size > 0 ? "Clear all" : "Try an example"}</ExampleButton>
        </p>
        <CopyButton value={asText(answers)} what="checklist" />
      </div>
      <ol className="divide-y border-y">
        {CHECKS.map((check, index) => (
          <CheckRow key={check.id} check={check} number={index + 1} answer={answers.get(check.id)} onAnswer={(answer) => setAnswers(new Map(answers).set(check.id, answer))} />
        ))}
      </ol>

      <ResultSection title="Already paid a fake shop?">
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-6">
          <li>Call your bank at once and ask it to stop the payment.</li>
          <li>
            Report it to the <ExternalLink href="https://iasc.ojk.go.id/">Indonesia Anti-Scam Centre of the OJK</ExternalLink>. It asks banks to hold the money and block the account. The sooner, the better the chance.
          </li>
          <li>
            Report the account number on <ExternalLink href="https://cekrekening.id/">CekRekening</ExternalLink>, so that others are warned.
          </li>
          <li>Go to the police with the chat, the receipt and the address of the page. Beware of people who offer to get your money back for a fee.</li>
        </ol>
      </ResultSection>
      <Footnote>The official links were checked on {CHECKED_ON}. Your answers are not stored.</Footnote>
    </>
  );
}

function CheckRow({ check: { id, title, how, wrong, links, isSerious }, number, answer, onAnswer }: { check: Check; number: number; answer?: Answer; onAnswer: (answer: Answer) => void }) {
  return (
    <li className="py-4">
      <h2 className="font-medium">
        {number}. {title}
      </h2>
      <div className="mt-1 space-y-1 text-sm leading-6 text-muted-foreground">
        <p>{how}</p>
        <p>
          <span className="text-foreground">{isSerious ? "Stop when: " : "Bad sign: "}</span>
          {wrong}
        </p>
        {links && (
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            {links.map(({ label, href }) =>
              href.startsWith("/") ? (
                <Link key={href} href={href} className="text-foreground underline underline-offset-4">
                  {label}
                </Link>
              ) : (
                <ExternalLink key={href} href={href}>
                  {label}
                </ExternalLink>
              ),
            )}
          </p>
        )}
      </div>
      <fieldset className="mt-1">
        <legend className="sr-only">{title}</legend>
        <div className="flex flex-wrap gap-x-6">
          {CHOICES.map(({ value, label }) => (
            <label key={value} className="flex min-h-9 items-center gap-2 text-sm">
              <input type="radio" name={`check-${id}`} checked={answer === value} onChange={() => onAnswer(value)} className="size-4 accent-primary" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </li>
  );
}
