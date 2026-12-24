"use client";

import { Footnote, Notice, ResultSection, ValueList } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { INVALID_DOMAIN, parseDomain } from "@/lib/domain";
import { plural } from "@/lib/format";
import type { DkimResult } from "./types";

const SECOND = { field: "selector", label: "Selector, if you know it" };
const WHERE = "Open an email from this domain, show its source, and look for s= in the DKIM-Signature header.";

export function DkimChecker() {
  return (
    <ServerTool<DkimResult>
      slug="dkim-checker"
      field="domain"
      second={SECOND}
      label="Domain or URL"
      button="Check"
      example="github.com"
      hint="Without a selector, common ones are tried."
      parse={parseDomain}
      invalid={INVALID_DOMAIN}
      title={(result) => result.domain}
      filename={(result) => (result.keys.length > 0 ? `telisik-dkim-${result.domain}.json` : null)}
    >
      {(result) => (
        <>
          <Verdict result={result} />
          {!result.sendsNoMail && result.keys.map(({ name, selector, kind, record, remarks }) => (
            <ResultSection key={name + record} title={selector}>
              <ValueList items={[{ label: "Key", value: kind }, { label: "Published at", value: name }, { label: "Record", value: record }]} />
              {remarks.map((remark) => (
                <p key={remark} className="mt-2 text-sm text-muted-foreground">
                  {remark}
                </p>
              ))}
            </ResultSection>
          ))}
          <Footnote checkedAt={result.checkedAt}>
            {result.selector ? "Only this selector was checked." : `${result.tried.length} common selectors were tried. The domain can have others, which cannot be listed.`}
          </Footnote>
        </>
      )}
    </ServerTool>
  );
}

function Verdict({ result: { selector, keys, sendsNoMail } }: { result: DkimResult }) {
  if (sendsNoMail)
    return <Notice title="This domain sends no signed mail">Every selector has a withdrawn key. Owners do that for domains that never send email.</Notice>;
  if (keys.length === 0)
    return selector ? (
      <Notice tone="danger" title={`No key for ${selector}`}>Mail that is signed with this selector does not pass DKIM. Check the spelling. {WHERE}</Notice>
    ) : (
      <Notice tone="neutral" title="No key under a common name">This does not prove that DKIM is missing. {WHERE} Then enter that selector.</Notice>
    );
  const bad = keys.filter(({ status }) => status === "damaged" || status === "weak").length;
  const good = keys.filter(({ status }) => status === "good").length;
  if (bad > 0) return <Notice tone="danger" title={`${plural(bad, "key")} should be replaced`}>See below for the reason.</Notice>;
  if (good === 0) return <Notice tone="neutral" title="Only withdrawn keys">Mail signed with these selectors no longer passes.</Notice>;
  return <Notice title={`${plural(good, "good key")}`}>Receivers can check that signed mail comes from this domain and was not changed on the way.</Notice>;
}
