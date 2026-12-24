"use client";

import { useState } from "react";
import { CheckBox, Choice, Field, Group } from "@/components/form";
import { Remarks } from "@/components/record-tool";
import { ExampleButton, Footnote, Notice, ResultSection, ValueList } from "@/components/result";
import { buildSpf, PROVIDERS, spfRemarks, type SpfForm } from "./spf";

const EMPTY: SpfForm = { includes: [], website: false, mailServers: false, addresses: "", others: "", rest: "soft" };
const EXAMPLE: SpfForm = { ...EMPTY, includes: ["_spf.google.com"], addresses: "203.0.113.5" };
const REST = [
  { id: "soft", label: "Treat it as suspicious (~all). The usual choice, together with DMARC." },
  { id: "fail", label: "Refuse it (-all). Some receivers then also refuse forwarded mail." },
] as const;

export function SpfGenerator() {
  const [form, setForm] = useState(EMPTY);
  const change = (part: Partial<SpfForm>) => setForm((current) => ({ ...current, ...part }));
  const result = buildSpf(form);
  const isEmpty = result.record === "v=spf1 -all";
  const wrong = (items: string[], what: string) => (items.length > 0 ? `Left out, because this is not ${what}: ${items.join(", ")}` : undefined);

  return (
    <>
      <div className="space-y-6">
        <Group legend="Which services send email for your domain?" className="grid gap-x-6 sm:grid-cols-2">
          {PROVIDERS.map(({ name, include }) => (
            <CheckBox
              key={include}
              label={name}
              checked={form.includes.includes(include)}
              onChange={(checked) => change({ includes: checked ? [...form.includes, include] : form.includes.filter((item) => item !== include) })}
            />
          ))}
        </Group>
        <Group legend="Do your own servers send email?">
          <CheckBox label="The server of the website (a)" checked={form.website} onChange={(website) => change({ website })} />
          <CheckBox label="The servers that receive email (mx)" checked={form.mailServers} onChange={(mailServers) => change({ mailServers })} />
        </Group>
        <Field label="IP addresses that send email" value={form.addresses} onChange={(addresses) => change({ addresses })} multiline error={wrong(result.wrongAddresses, "an IP address or range")} hint="Such as 203.0.113.5 or 203.0.113.0/24, one per line." />
        <Field label="Other services" value={form.others} onChange={(others) => change({ others })} error={wrong(result.wrongDomains, "a domain name")} hint="The name after include: in the instructions of the service." />
        <Choice legend="What should happen to email from other servers?" options={REST} value={form.rest} onChange={(rest) => change({ rest })} />
        <p className="text-sm text-muted-foreground">
          <ExampleButton onClick={() => setForm(EXAMPLE)}>Try an example</ExampleButton>
        </p>
      </div>

      <ResultSection title="Your SPF record">
        <ValueList items={[{ label: "Type", value: "TXT" }, { label: "Name", value: "@" }, { label: "Value", value: result.record }]} />
      </ResultSection>
      {isEmpty && (
        <div className="mt-4">
          <Notice tone="neutral" title="This record says that the domain sends no email">Choose what sends your email above. Publish it like this only for a domain that never sends any.</Notice>
        </div>
      )}
      <Remarks items={spfRemarks(result)} />
      <Footnote>
        A domain may have only one SPF record. If there is one already, replace it instead of adding a second. The name @ stands for the domain itself.
      </Footnote>
    </>
  );
}
