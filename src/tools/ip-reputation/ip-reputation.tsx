"use client";

import { ExternalLink, Footnote, Notice, ValueList } from "@/components/result";
import { ServerTool } from "@/components/server-tool";
import { countryName, formatTime, plural } from "@/lib/format";
import { INVALID_IP, parseIp } from "@/lib/ip";
import { levelOf, REPORT_DAYS, type IpReputation as Result, type Level } from "./types";

const LEVELS: Record<Level, { tone: "danger" | "accent"; title: string; text: string }> = {
  high: { tone: "danger", title: "Likely used for abuse", text: "Many people reported this address recently. If you run a server, blocking it is reasonable." },
  medium: { tone: "danger", title: "Suspicious", text: "There are reports, but not enough to be sure. Look at when they were made." },
  low: { tone: "accent", title: "Few signs of abuse", text: "There are some reports. Shared and home addresses often get a few by mistake or from an earlier user." },
  none: { tone: "accent", title: "No reports", text: "Nobody reported this address in this period. That does not prove it is safe." },
};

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
      title={(result) => result.ip}
      filename={(result) => `telisik-reputation-${result.ip.replaceAll(":", "-")}.json`}
    >
      {(result) => {
        const { tone, title, text } = LEVELS[levelOf(result)];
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
            <Notice tone={tone} title={title}>
              {text}
            </Notice>
            <div className="mt-6">
              <ValueList items={rows} />
            </div>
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
