"use client";

import { ExternalLink, Footnote, ValueList } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { countryName, formatTime, plural } from "@/lib/format";
import { INVALID_IP, parseIp } from "@/lib/ip";
import { judgeReputation } from "./judge";
import { REPORT_DAYS, type IpReputation as Result } from "./types";

export function IpReputation() {
  return (
    <ServerTool<Result>
      slug="ip-reputation"
      field="ip"
      label="IP address"
      button="Check"
      example="1.1.1.1"
      parse={parseIp}
      invalid={INVALID_IP}
      judge={judgeReputation}
      title={(result) => result.ip}
      filename={(result) => `telisik-reputation-${result.ip.replaceAll(":", "-")}.json`}
    >
      {(result) => {
        const rows = [
          ["Abuse score", `${result.score} of 100`],
          ["Reports", `${plural(result.reports, "report")} from ${plural(result.reporters, "reporter")}`],
          ["Last report", result.lastReportedAt && formatTime(result.lastReportedAt)],
          ["Provider", result.provider],
          ["Provider's domain", result.domain],
          ["Used for", result.usage],
          ["Country", result.country && countryName(result.country)],
          ["Tor", result.tor ? "Part of the Tor network, which many people share" : null],
        ].flatMap(([label, value]) => (value ? [{ label: label!, value }] : []));
        return (
          <>
            <ValueList items={rows} />
            <Footnote checkedAt={result.checkedAt}>
              Covers the last {REPORT_DAYS} days. The score is how sure AbuseIPDB is that the address is used for abuse.{" "}
              <ExternalLink href={`https://www.abuseipdb.com/check/${encodeURIComponent(result.ip)}`}>See the reports on AbuseIPDB</ExternalLink>
            </Footnote>
          </>
        );
      }}
    </ServerTool>
  );
}
