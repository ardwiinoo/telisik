"use client";

import { Remarks } from "@/components/record-tool";
import { Footnote, Notice, ValueList } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { INVALID_DOMAIN, parseDomain } from "@/lib/domain";
import { formatDate } from "@/lib/format";
import type { BimiResult } from "./types";

export function BimiChecker() {
  return (
    <ServerTool<BimiResult>
      slug="bimi-checker"
      field="domain"
      label="Domain or URL"
      button="Check"
      example="cnn.com"
      parse={parseDomain}
      invalid={INVALID_DOMAIN}
      title={(result) => result.domain}
      filename={(result) => (result.status === "missing" ? null : `telisik-bimi-${result.domain}.json`)}
    >
      {(result) => (
        <>
          <Verdict result={result} />
          {result.status !== "missing" && (
            <div className="mt-6">
              <ValueList items={rowsOf(result)} />
            </div>
          )}
          {result.status === "found" && (
            <>
              <Remarks title="To fix" items={result.findings.filter(({ blocks }) => blocks).map(({ text }) => text)} />
              <Remarks items={result.findings.filter(({ blocks }) => !blocks).map(({ text }) => text)} />
            </>
          )}
          <Footnote checkedAt={result.checkedAt}>
            Each mail app decides for itself which logos it shows, also by the reputation of the sender. Domains can have more records under other selectors.
          </Footnote>
        </>
      )}
    </ServerTool>
  );
}

function rowsOf(result: Exclude<BimiResult, { status: "missing" }>) {
  const rows = [{ label: "Record", value: result.record }];
  if (result.status === "declined") return rows;
  const { inheritedFrom, logoUrl, policy, certificate } = result;
  if (inheritedFrom) rows.push({ label: "Inherited from", value: inheritedFrom });
  if (logoUrl) rows.push({ label: "Logo", value: logoUrl });
  if (policy) rows.push({ label: "DMARC policy", value: policy });
  if (certificate) {
    rows.push({ label: "Certificate", value: certificate.url });
    if (certificate.issuer) rows.push({ label: "Issued by", value: certificate.issuer });
    if (certificate.validTo) rows.push({ label: "Valid until", value: formatDate(certificate.validTo) });
  }
  return rows;
}

function Verdict({ result }: { result: BimiResult }) {
  if (result.status === "missing")
    return <Notice tone="neutral" title="No BIMI record">Mail from this domain is shown without a logo of its own. That is common and not a fault.</Notice>;
  if (result.status === "declined")
    return <Notice tone="neutral" title="The owner wants no logo">The record is empty on purpose, so mail apps show none.</Notice>;
  if (result.findings.some(({ blocks }) => blocks)) return <Notice tone="danger" title="Mail apps will not show this logo">The record exists, but something it depends on is not right.</Notice>;
  return result.certificate ? <Notice title="Ready">Mail apps that support BIMI can show the logo.</Notice> : <Notice title="Ready for some mail apps">Those that ask for a certificate will not show the logo.</Notice>;
}
