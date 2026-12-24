"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Footnote, Notice, ResultSection } from "@/components/result";
import { Button } from "@/components/ui/button";
import { MESSAGES, scoreText, type Message } from "./messages";

export function PhishingQuiz() {
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [at, setAt] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const hasMoved = useRef(false);
  const message = MESSAGES[at];
  const answer = answers[at];
  const right = answers.filter((given, index) => given === MESSAGES[index].isPhishing).length;

  useEffect(() => {
    // Keeps keyboard and screen reader users at the new message instead of at the vanished button.
    if (hasMoved.current) heading.current?.focus();
  }, [at]);

  function go(next: number) {
    hasMoved.current = true;
    if (next === 0) setAnswers([]);
    setAt(next);
  }

  if (!message)
    return (
      <>
        <h2 ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">
          {right} of {MESSAGES.length} right
        </h2>
        <p className="mt-1 text-muted-foreground">{scoreText(right, MESSAGES.length)}</p>
        <ResultSection title="Your answers">
          <ul className="divide-y border-y text-sm leading-6">
            {MESSAGES.map((item, index) => (
              <li key={item.id} className="flex flex-wrap justify-between gap-x-4 py-2">
                <span className="min-w-0 wrap-anywhere">
                  {item.subject ?? item.from}, {item.isPhishing ? "phishing" : "genuine"}
                </span>
                <span className={answers[index] === item.isPhishing ? "text-muted-foreground" : "text-destructive"}>{answers[index] === item.isPhishing ? "Right" : "Wrong"}</span>
              </li>
            ))}
          </ul>
        </ResultSection>
        <Button onClick={() => go(0)} className="mt-6 h-11 px-4">
          Start again
        </Button>
        <Footnote>
          Got a real message you doubt? Put it in the{" "}
          <Link href="/tools/scam-chat-checker" className="text-foreground underline underline-offset-4">
            Scam Chat Checker
          </Link>
          .
        </Footnote>
      </>
    );

  return (
    <>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 ref={heading} tabIndex={-1} className="font-semibold outline-none">
          Message {at + 1} of {MESSAGES.length}
        </h2>
        <p className="text-sm text-muted-foreground">{right} right so far</p>
      </div>
      <MessageCard message={message} />

      {answer === undefined ? (
        <fieldset className="mt-5">
          <legend className="mb-2 text-sm text-muted-foreground">What do you think?</legend>
          <div className="flex gap-3">
            <Button onClick={() => setAnswers([...answers, true])} className="h-11 px-5">
              Phishing
            </Button>
            <Button onClick={() => setAnswers([...answers, false])} variant="outline" className="h-11 px-5">
              Genuine
            </Button>
          </div>
        </fieldset>
      ) : null}
      <div aria-live="polite" className="mt-6 empty:hidden">
        {answer !== undefined && (
          <Notice tone={answer === message.isPhishing ? "accent" : "danger"} title={`${answer === message.isPhishing ? "Right" : "Wrong"}, this is ${message.isPhishing ? "phishing" : "genuine"}`}>
            <ul className="space-y-2 text-sm leading-6">
              {message.clues.map((clue) => (
                <li key={clue}>{clue}</li>
              ))}
            </ul>
          </Notice>
        )}
      </div>
      {answer !== undefined && (
        <Button onClick={() => go(at + 1)} className="mt-5 h-11 px-5">
          {at + 1 < MESSAGES.length ? "Next message" : "See your score"}
        </Button>
      )}
      <Footnote>The messages are made up, and so are the companies in them. Your answers are not stored.</Footnote>
    </>
  );
}

function MessageCard({ message: { kind, from, subject, body } }: { message: Message }) {
  return (
    <article aria-label={kind} className="border bg-popover">
      <dl className="border-b px-4 py-3 text-sm leading-6">
        {[["Kind", kind], ["From", from], ...(subject ? [["Subject", subject]] : [])].map(([label, value]) => (
          <div key={label} className="flex gap-3">
            <dt className="w-14 shrink-0 text-muted-foreground">{label}</dt>
            <dd className="min-w-0 wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="p-4 leading-7 wrap-anywhere whitespace-pre-line">{body}</p>
    </article>
  );
}
