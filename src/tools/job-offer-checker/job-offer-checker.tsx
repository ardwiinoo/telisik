"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { CopyButton } from "@/components/copy-button";
import { ExampleButton, ExternalLink, Footnote, Notice, ResultSection } from "@/components/result";
import { ToolOutput, useToolRun } from "@/components/server-tool";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { callTool } from "@/lib/call-tool";
import { formatDate } from "@/lib/format";
import { toolHref } from "@/tools/registry";
import { ageText, type WhoisResult } from "@/tools/whois/types";
import { findAddresses } from "./address-rules";
import { checkOffer } from "./check";
import { EXAMPLE } from "./example";
import type { DomainAge, Offer, OfferResult, Risk, Sign } from "./types";

const EMPTY: Offer = { text: "", link: "", email: "", company: "", address: "" };
const MAX_TEXT = 50_000;
/** The company search of the Directorate General of General Legal Administration. */
const AHU_SEARCH = "https://ahu.go.id/pencarian/profil-pt";

const FIELDS: { name: Exclude<keyof Offer, "text">; label: string; inputMode?: "url" | "email" }[] = [
  { name: "link", label: "Link in the offer", inputMode: "url" },
  { name: "email", label: "HR email address", inputMode: "email" },
  { name: "company", label: "Company name" },
  { name: "address", label: "Company address" },
];

type Errors = Partial<Record<keyof Offer, string>>;

function findErrors(offer: Offer): Errors {
  const errors: Errors = {};
  if (!offer.text.trim()) errors.text = "Paste the text of the job offer first.";
  else if (offer.text.length > MAX_TEXT) errors.text = "This text is too long. Paste only the offer itself, up to 50,000 characters.";
  const none = { text: "", link: "", email: "" };
  if (offer.link.trim() && findAddresses({ ...none, link: offer.link }).links.length === 0) errors.link = "Enter a web address, such as https://example.com, or leave this empty.";
  if (offer.email.trim() && findAddresses({ ...none, email: offer.email }).emails.length === 0) errors.email = "Enter an email address, such as hr@example.com, or leave this empty.";
  return errors;
}

export function JobOfferChecker() {
  const [offer, setOffer] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const checked = useRef(EMPTY);
  const { state, start, reset } = useToolRun<OfferResult>((_, signal) =>
    checkOffer(checked.current, (domain) => callTool<WhoisResult>("whois", { domain }, signal)),
  );

  function change(part: Partial<Offer>) {
    setOffer({ ...offer, ...part });
    setErrors({});
    // A rating must never stand next to an offer it does not belong to.
    reset();
  }

  function check(next: Offer) {
    setOffer(next);
    const found = findErrors(next);
    setErrors(found);
    const [firstWrong] = Object.keys(found);
    if (firstWrong) {
      reset();
      document.getElementById(`offer-${firstWrong}`)?.focus();
      return;
    }
    checked.current = next;
    void start("the offer");
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    check(offer);
  }

  const describe = (name: keyof Offer) => ({ "aria-invalid": Boolean(errors[name]), "aria-describedby": errors[name] ? `offer-${name}-error` : undefined });
  const errorText = (name: keyof Offer) =>
    errors[name] && (
      <p id={`offer-${name}-error`} role="alert" className="mt-1 text-sm text-destructive">
        {errors[name]}
      </p>
    );

  return (
    <>
      {/* The fields have no name, so a form sent before the page is ready cannot put them in the address. */}
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="offer-text" className="mb-2 block text-sm text-muted-foreground">
          Text of the job offer
        </label>
        <Textarea
          id="offer-text"
          value={offer.text}
          onChange={(event) => change({ text: event.target.value })}
          autoComplete="off"
          spellCheck={false}
          required
          {...describe("text")}
          className="field-sizing-fixed h-44 text-base wrap-anywhere md:text-sm"
        />
        {errorText("text")}
        <p className="mt-2 mb-5 text-sm text-muted-foreground">
          In Indonesian or English. <ExampleButton onClick={() => check(EXAMPLE)}>Try an example</ExampleButton>
        </p>

        <fieldset>
          <legend className="mb-2 text-sm text-muted-foreground">If you have them</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map(({ name, label, inputMode }) => (
              <div key={name}>
                <label htmlFor={`offer-${name}`} className="mb-1 block text-sm">
                  {label}
                </label>
                <Input
                  id={`offer-${name}`}
                  value={offer[name]}
                  onChange={(event) => change({ [name]: event.target.value })}
                  inputMode={inputMode}
                  autoCapitalize={inputMode && "none"}
                  autoComplete="off"
                  spellCheck={false}
                  {...describe(name)}
                  className="h-10 text-base md:text-sm"
                />
                {errorText(name)}
              </div>
            ))}
          </div>
        </fieldset>
        <Button type="submit" className="mt-5 h-11 px-4">
          Check offer
        </Button>
        <p className="mt-3 text-sm text-muted-foreground">
          The offer is read in your browser and not stored. Only the domain names of its links and email addresses are sent, to look up how old they are.
        </p>
      </form>

      <ToolOutput
        state={state}
        onRetry={() => check(offer)}
        waiting="Looking up how old the domains are. Some registries need up to 20 seconds."
        title={() => "Result"}
        filename={() => "telisik-job-offer.json"}
      >
        {(result) => (
          <>
            <RiskNotice risk={result.risk} />
            {result.signs.length > 0 && (
              <ResultSection title="Why">
                <ul className="divide-y border-y">
                  {result.signs.map((sign) => (
                    <SignRow key={sign.id} sign={sign} />
                  ))}
                </ul>
              </ResultSection>
            )}
            {result.domains.length > 0 && <Domains domains={result.domains} />}
            <ManualChecks company={offer.company.trim()} address={offer.address.trim()} />
            <Footnote>This goes by fixed rules, which miss new tricks and sometimes flag honest offers. You decide.</Footnote>
          </>
        )}
      </ToolOutput>
    </>
  );
}

const RISKS: Record<Risk, { tone: "danger" | "accent" | "neutral"; title: string; text: string }> = {
  high: { tone: "danger", title: "High risk", text: "Do not pay, install anything or send your ID card, bank details or codes until you have confirmed the job through the company's official contacts." },
  medium: { tone: "accent", title: "Medium risk", text: "Some things need an explanation. Do the checks below before you share personal data." },
  low: { tone: "neutral", title: "Low risk", text: "Little or nothing suspicious was found. That does not prove the offer is real, so still do the checks below." },
};

function RiskNotice({ risk }: { risk: Risk }) {
  const { tone, title, text } = RISKS[risk];
  return (
    <Notice tone={tone} title={title}>
      {text}
    </Notice>
  );
}

const STRENGTH = { strong: "Strong sign", medium: "Medium sign", weak: "Weak sign" };

function SignRow({ sign }: { sign: Sign }) {
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="font-medium">{sign.title}</h3>
        <span className={`text-sm ${sign.strength === "strong" ? "text-destructive" : "text-muted-foreground"}`}>{STRENGTH[sign.strength]}</span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{sign.detail}</p>
      {sign.quotes.map((quote) => (
        <p key={quote} className="mt-1 font-mono text-sm wrap-anywhere">
          {sign.id === "short-link" ? <Link href={toolHref("short-link-expander", quote)} className="text-foreground underline underline-offset-4">{quote}</Link> : quote}
        </p>
      ))}
    </li>
  );
}

function describeAge(age: DomainAge): string {
  if (!age.known) return `Not checked. ${age.reason}`;
  if ("notRegistered" in age) return "Not registered";
  return `Registered ${formatDate(age.registeredAt)}, ${ageText(age.days)} ago`;
}

function Domains({ domains }: { domains: DomainAge[] }) {
  return (
    <ResultSection title="Age of the domains">
      <dl className="divide-y border-y">
        {domains.map((age) => (
          <div key={age.domain} className="py-2 text-sm leading-6 sm:grid sm:grid-cols-[14rem_1fr] sm:gap-x-4">
            <dt className="font-mono wrap-anywhere">{age.domain}</dt>
            <dd className="text-muted-foreground">{describeAge(age)}</dd>
          </div>
        ))}
      </dl>
    </ResultSection>
  );
}

function ManualChecks({ company, address }: { company: string; address: string }) {
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address || company)}`;
  const search = `https://www.google.com/search?q=${encodeURIComponent(`"${company}" official website`)}`;
  return (
    <ResultSection title="Check yourself">
      <ul className="divide-y border-y text-sm leading-6 text-muted-foreground [&>li]:py-3">
        <li>
          <ExternalLink href={AHU_SEARCH}>Search the company on AHU Online</ExternalLink>
          <p>The state register of companies. A PT should be there. Not finding it proves nothing yet, because the register keeps other kinds of business elsewhere.</p>
          {company && (
            <p className="flex flex-wrap items-center gap-x-2">
              <span className="font-mono text-foreground wrap-anywhere">{company}</span>
              <CopyButton value={company} what="company name" />
            </p>
          )}
        </li>
        <li>
          {address || company ? <ExternalLink href={maps}>Look up the {address ? "address" : "company"} on Google Maps</ExternalLink> : <span className="text-foreground">Look up the address on Google Maps</span>}
          <p>{address || company ? "Is there an office with this name, with photos and reviews from before the offer?" : "Fill in the address or company name above to get a link."}</p>
        </li>
        <li>
          {company ? <ExternalLink href={search}>Find the official website of the company</ExternalLink> : <span className="text-foreground">Find the official website of the company</span>}
          <p>{company ? "Is the job listed there? Call the number on that website, not the one in the offer." : "Fill in the company name above to get a link."}</p>
        </li>
      </ul>
    </ResultSection>
  );
}
