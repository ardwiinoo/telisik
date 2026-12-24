"use client";

import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { Notice } from "@/components/result";
import { CHECKED_ON, remainingAsText, stepsFor, type Phone, type Step } from "./guide";

const PHONES: { value: Phone; label: string }[] = [
  { value: "android", label: "Android" },
  { value: "iphone", label: "iPhone" },
];

export function LostPhoneGuide() {
  const [phone, setPhone] = useState<Phone>("android");
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const steps = stepsFor(phone);

  function toggle(id: string) {
    const next = new Set(done);
    if (!next.delete(id)) next.add(id);
    setDone(next);
  }

  return (
    <>
      <fieldset>
        <legend className="mb-1 text-sm text-muted-foreground">Which phone did you lose?</legend>
        <div className="flex gap-6">
          {PHONES.map(({ value, label }) => (
            <label key={value} className="flex min-h-9 items-center gap-2">
              <input
                type="radio"
                checked={phone === value}
                onChange={() => setPhone(value)}
                className="size-4 accent-primary"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 mb-2 flex min-h-8 flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-muted-foreground">
          {done.size} of {steps.length} steps done
        </p>
        {done.size < steps.length && <CopyButton value={remainingAsText(steps, done)} what="remaining steps" />}
      </div>
      <ol className="divide-y border-y">
        {steps.map((step, index) => (
          <GuideStep
            key={step.id}
            step={step}
            number={index + 1}
            done={done.has(step.id)}
            onToggle={() => toggle(step.id)}
          />
        ))}
      </ol>

      <div className="mt-8 space-y-4 text-sm">
        <Notice tone="neutral">
          If you know where the phone is and someone has it, do not go there alone. Give the location to the police.
        </Notice>
        <p className="text-muted-foreground">
          Contacts and links were checked on the companies&apos; own sites on {CHECKED_ON}. Ticks are not saved, in case
          you are using someone else&apos;s device.
        </p>
      </div>
    </>
  );
}

function GuideStep({ step, number, done, onToggle }: { step: Step; number: number; done: boolean; onToggle: () => void }) {
  return (
    <li className="py-4">
      <label className="flex items-start gap-3">
        <input type="checkbox" checked={done} onChange={onToggle} className="mt-1 size-4 shrink-0 accent-primary" />
        <span className={`font-medium ${done ? "text-muted-foreground line-through" : ""}`}>
          {number}. {step.title}
        </span>
      </label>
      {!done && (
        <div className="mt-2 space-y-2 pl-7 text-sm leading-6">
          {step.details.map((detail) => (
            <p key={detail}>{detail}</p>
          ))}
          {step.contacts?.map((contact) => (
            <p key={contact.name}>
              <span className="font-medium">{contact.name}:</span> {contact.how} (
              <ExternalLink href={contact.source}>source</ExternalLink>)
            </p>
          ))}
          {step.links && (
            <p className="flex flex-wrap gap-x-4 gap-y-1">
              {step.links.map((link) => (
                <ExternalLink key={link.href} href={link.href}>
                  {link.label}
                </ExternalLink>
              ))}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">
      {children}
    </a>
  );
}
