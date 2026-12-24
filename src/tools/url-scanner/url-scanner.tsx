"use client";

import { ExternalLink, Footnote, Notice, ValueList } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { countryName } from "@/lib/format";
import { INVALID_URL, parseWebUrl } from "@/lib/web-url";
import { scan } from "./scan";
import type { ScanReport, ScanResult } from "./types";

export function UrlScanner() {
  return (
    <ServerTool<ScanResult>
      slug="url-scanner"
      field="url"
      label="Link to scan"
      button="Scan"
      verb="Scanning"
      waiting="A remote browser is opening the link. This usually takes 15 to 60 seconds."
      hint="The link is sent to urlscan.io. The scan is not public, but paying customers of urlscan.io can see it. Do not scan links that contain a password, a reset code or other private data."
      example="https://example.com/"
      parse={parseWebUrl}
      invalid={INVALID_URL}
      run={scan}
      runFromAddress={false}
      title={(result) => result.asked}
      filename={(result) => (result.status === "done" ? "telisik-url-scan.json" : null)}
    >
      {(result) => (
        <>
          {result.status === "done" ? (
            <Report report={result.report} />
          ) : (
            <Notice tone="neutral" title="Still scanning">
              This site takes longer than usual. The report below fills in once it is done.
            </Notice>
          )}
          <Footnote checkedAt={result.checkedAt}>
            <ExternalLink href={result.reportUrl}>Full report on urlscan.io</ExternalLink>
          </Footnote>
        </>
      )}
    </ServerTool>
  );
}

function Report({ report }: { report: ScanReport }) {
  const rows = [
    ["Final address", report.url],
    ["Page title", report.title],
    ["Status", report.status],
    ["Imitates", report.brands.join(", ")],
    ["Categories", report.categories.join(", ")],
    ["Server", report.server],
    ["IP address", report.ip],
    ["Country", report.country && countryName(report.country)],
    ["Threat score", `${report.score} (from -100, harmless, to 100, malicious)`],
  ].flatMap(([label, value]) => (value ? [{ label: label!, value }] : []));
  return (
    <>
      {report.malicious ? (
        <Notice tone="danger" title="This link looks malicious">
          Do not open it. If you entered a password there, change it now, everywhere you use it.
        </Notice>
      ) : (
        <Notice title="No threat found">
          That does not mean the link is safe. New scam pages are often not recognised yet, so check the final address and the screenshot.
        </Notice>
      )}
      {report.screenshotUrl && (
        <p className="mt-4">
          <ExternalLink href={report.screenshotUrl}>See a screenshot of the page</ExternalLink>
        </p>
      )}
      <div className="mt-6">
        <ValueList items={rows} />
      </div>
    </>
  );
}
