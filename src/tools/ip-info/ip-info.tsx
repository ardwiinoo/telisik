"use client";

import { CopyButton } from "@/components/copy-button";
import { ExternalLink, Footnote, Notice, ResultSection, RowList } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { plural } from "@/lib/format";
import { INVALID_IP, parseIp } from "@/lib/ip";
import { usualService, type IpInfo as Result } from "./types";

export function IpInfo() {
  return (
    <ServerTool<Result>
      slug="ip-info"
      field="ip"
      label="IP address"
      button="Look up"
      verb="Looking up"
      example="1.1.1.1"
      parse={parseIp}
      invalid={INVALID_IP}
      title={(result) => result.ip}
      filename={(result) => (result.status === "found" ? `telisik-ip-${result.ip.replaceAll(":", "-")}.json` : null)}
    >
      {(result) => (
        <>
          {result.status === "unknown" ? (
            <Notice title="No open ports seen">
              Shodan has nothing on this address. That does not prove that nothing is open: it does not scan every port, and some networks
              block it.
            </Notice>
          ) : (
            <Found result={result} />
          )}
          <Footnote checkedAt={result.checkedAt}>Shodan updates this data once a week, so it can be out of date.</Footnote>
        </>
      )}
    </ServerTool>
  );
}

function Found({ result: { ports, hostnames, software, tags, vulnerabilities } }: { result: Extract<Result, { status: "found" }> }) {
  return (
    <>
      {vulnerabilities.length > 0 && (
        <Notice tone="danger" title={plural(vulnerabilities.length, "possible vulnerability", "possible vulnerabilities")}>
          They are guessed from the software version that the address shows. Fixes are often added without changing the version, so check
          before you act.
        </Notice>
      )}
      <Group title="Open ports" what="ports" values={ports.map(String)} notes={ports.map(usualService)} empty="None seen." />
      <Group title="Host names" what="host names" values={hostnames} />
      <Group title="Software" what="software" values={software} />
      <Group title="Tags" what="tags" values={tags} />
      {vulnerabilities.length > 0 && (
        <ResultSection title="Possible vulnerabilities" action={<CopyButton value={vulnerabilities.join("\n")} what="all vulnerabilities" />}>
          <ul className="grid grid-cols-1 gap-x-4 border-y py-2 font-mono text-sm leading-7 sm:grid-cols-3">
            {vulnerabilities.map((id) => (
              <li key={id}>
                <ExternalLink href={`https://nvd.nist.gov/vuln/detail/${encodeURIComponent(id)}`}>{id}</ExternalLink>
              </li>
            ))}
          </ul>
        </ResultSection>
      )}
    </>
  );
}

function Group({ title, what, values, notes, empty }: { title: string; what: string; values: string[]; notes?: (string | undefined)[]; empty?: string }) {
  if (values.length === 0 && !empty) return null;
  return (
    <ResultSection title={title} action={values.length > 1 && <CopyButton value={values.join("\n")} what={`all ${what}`} />}>
      {values.length > 0 ? <RowList what={title} items={values.map((value, i) => ({ value, note: notes?.[i] }))} /> : <p>{empty}</p>}
    </ResultSection>
  );
}
