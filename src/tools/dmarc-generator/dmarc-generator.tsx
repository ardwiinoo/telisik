"use client";

import { useState } from "react";
import { CheckBox, Choice, Field, Group } from "@/components/form";
import { Remarks } from "@/components/record-tool";
import { ExampleButton, Footnote, ResultSection, ValueList } from "@/components/result";
import { buildDmarc, type DmarcForm } from "./dmarc";

const START: DmarcForm = { domain: "", policy: "none", isTest: false, subdomains: "same", reports: "", strictDkim: false, strictSpf: false };
const EXAMPLE: DmarcForm = { ...START, domain: "example.com", policy: "quarantine", reports: "dmarc@example.com" };
const POLICIES = [
  { id: "none", label: "Nothing, only send reports (none). Start here." },
  { id: "quarantine", label: "Put it in spam (quarantine)" },
  { id: "reject", label: "Refuse it (reject)" },
] as const;
const SUBDOMAINS = [
  { id: "same", label: "The same" },
  { id: "none", label: "Nothing (none)" },
  { id: "quarantine", label: "Put it in spam (quarantine)" },
  { id: "reject", label: "Refuse it (reject)" },
] as const;

export function DmarcGenerator() {
  const [form, setForm] = useState(START);
  const change = (part: Partial<DmarcForm>) => setForm((current) => ({ ...current, ...part }));
  const { name, record, wrongAddresses, remarks, permissions } = buildDmarc(form);

  return (
    <>
      <div className="space-y-6">
        <Field label="Your domain" value={form.domain} onChange={(domain) => change({ domain })} hint={<ExampleButton onClick={() => setForm(EXAMPLE)}>Try an example</ExampleButton>} />
        <Choice legend="What should receivers do with forged email?" options={POLICIES} value={form.policy} onChange={(policy) => change({ policy })} />
        {form.policy !== "none" && <CheckBox label="Test mode: apply one level less for now" checked={form.isTest} onChange={(isTest) => change({ isTest })} />}
        <Field
          label="Email address for reports"
          value={form.reports}
          onChange={(reports) => change({ reports })}
          error={wrongAddresses.length > 0 ? `Left out, because this is not an email address: ${wrongAddresses.join(", ")}` : undefined}
          hint="Receivers send a daily summary, made for software to read. Separate several addresses with a comma."
        />
        <Choice legend="And with forged email from subdomains?" options={SUBDOMAINS} value={form.subdomains} onChange={(subdomains) => change({ subdomains })} />
        <Group legend="Strict matching">
          <CheckBox label="DKIM must be signed by exactly this domain" checked={form.strictDkim} onChange={(strictDkim) => change({ strictDkim })} />
          <CheckBox label="SPF must pass for exactly this domain" checked={form.strictSpf} onChange={(strictSpf) => change({ strictSpf })} />
        </Group>
      </div>

      <ResultSection title="Your DMARC record">
        <ValueList items={[{ label: "Type", value: "TXT" }, { label: "Name", value: name }, { label: "Value", value: record }]} />
      </ResultSection>
      {permissions.length > 0 && (
        <ResultSection title="Also needed at the other domain">
          <p className="mb-2 text-sm">The reports go to another domain. It must allow that with a TXT record, or receivers will not send them.</p>
          {permissions.map((permission) => (
            <ValueList key={permission.name} items={[{ label: "Name", value: permission.name }, { label: "Value", value: permission.value }]} />
          ))}
        </ResultSection>
      )}
      <Remarks items={remarks} />
      <Footnote>
        This follows the standard of May 2026, RFC 9989. DMARC only works when SPF or DKIM is set up first. Some DNS services add your domain to the name by themselves, so enter only _dmarc there.
      </Footnote>
    </>
  );
}
