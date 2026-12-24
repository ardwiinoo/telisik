"use client";

import Link from "next/link";
import { Footnote, Notice, ResultSection, RowList } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { INVALID_DOMAIN, parseDomain } from "@/lib/domain";
import { toolHref } from "@/tools/registry";
import type { Dmarc, EmailAuthResult, Mail, Spf, SpfAll, Verdict } from "./types";

const VERDICTS: Record<Verdict, { tone: "danger" | "accent" | "neutral"; title: string; text: string }> = {
  rejected: { tone: "accent", title: "Forged mail is rejected", text: "Receivers that follow DMARC refuse mail that pretends to come from this domain." },
  marked: { tone: "accent", title: "Forged mail is marked as spam", text: "Receivers that follow DMARC put mail that pretends to come from this domain in spam." },
  partly: { tone: "danger", title: "Some forged mail gets through", text: "The policy covers only part of the mail that pretends to come from this domain." },
  open: { tone: "danger", title: "Forged mail can still arrive", text: "Nothing tells receivers to stop mail that pretends to come from this domain. To start, publish a DMARC record at _dmarc with v=DMARC1; p=none; rua=mailto: and your address, then tighten the policy." },
  unknown: { tone: "neutral", title: "No conclusion", text: "The DMARC record could not be fetched. Check again in a moment." },
};
const ALL: Record<SpfAll, string> = {
  "-": "Mail from other servers fails the check (-all).",
  "~": "Mail from other servers is suspicious (~all).",
  "?": "Mail from other servers is not judged (?all).",
  "+": "Mail from any server passes (+all).",
};
const FAILED = "Could not be fetched. Check again to retry.";

export function EmailAuthChecker() {
  return (
    <ServerTool<EmailAuthResult>
      slug="email-auth-checker"
      field="domain"
      label="Domain or URL"
      button="Check"
      example="example.com"
      parse={parseDomain}
      invalid={INVALID_DOMAIN}
      title={(result) => result.domain}
      filename={(result) => (result.status === "checked" ? `telisik-email-${result.domain}.json` : null)}
    >
      {(result) =>
        result.status === "not_found" ? (
          <Notice title="Not found in DNS">Check the spelling. If it is right, the domain is not registered or has been turned off.</Notice>
        ) : (
          <>
            <Notice tone={VERDICTS[result.verdict].tone} title={VERDICTS[result.verdict].title}>
              {VERDICTS[result.verdict].text}
            </Notice>
            <DmarcSection dmarc={result.dmarc} />
            <SpfSection spf={result.spf} />
            <MailSection mail={result.mail} />
            <Footnote checkedAt={result.checkedAt}>
              DKIM is not checked here, because it needs a selector.{" "}
              <Link href={toolHref("dkim-checker", result.domain)} className="text-foreground underline underline-offset-4">
                Check DKIM
              </Link>
            </Footnote>
          </>
        )
      }
    </ServerTool>
  );
}

function DmarcSection({ dmarc }: { dmarc: Dmarc }) {
  return (
    <ResultSection title="DMARC">
      {dmarc.status === "failed" && <p className="text-destructive">{FAILED}</p>}
      {dmarc.status === "missing" && <p>No DMARC record.</p>}
      <Records records={dmarc.records} what="DMARC record" />
      {dmarc.inheritedFrom && dmarc.records.length > 0 && (
        <p className="mt-2 text-sm">
          Inherited from <span className="font-mono">{dmarc.inheritedFrom}</span>. The policy for this name is {dmarc.policy ?? "not set"}.
        </p>
      )}
      <Problems items={dmarc.problems} />
    </ResultSection>
  );
}

function SpfSection({ spf }: { spf: Spf }) {
  return (
    <ResultSection title="SPF">
      {spf.status === "failed" && <p className="text-destructive">{FAILED}</p>}
      {spf.status === "missing" && <p>No SPF record.</p>}
      <Records records={spf.records} what="SPF record" />
      {spf.status === "found" && (
        <p className="mt-2 text-sm">
          {spf.all && `${ALL[spf.all]} `}
          {spf.lookups === null ? "The number of DNS lookups could not be counted." : `Uses ${spf.lookups} of 10 DNS lookups.`}
        </p>
      )}
      <Problems items={spf.problems} />
    </ResultSection>
  );
}

function MailSection({ mail }: { mail: Mail }) {
  return (
    <ResultSection title="Mail servers">
      {mail.status === "failed" && <p className="text-destructive">{FAILED}</p>}
      {mail.status === "missing" && <p>None. This domain probably does not receive mail, but its name can still be forged.</p>}
      {mail.status === "refuses" && <p>This domain states that it takes no mail.</p>}
      <Records records={mail.servers} what="mail server" />
    </ResultSection>
  );
}

function Records({ records, what }: { records: string[]; what: string }) {
  return records.length > 0 && <RowList what={what} items={records.map((value) => ({ value }))} />;
}

function Problems({ items }: { items: string[] }) {
  return (
    items.length > 0 && (
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    )
  );
}
