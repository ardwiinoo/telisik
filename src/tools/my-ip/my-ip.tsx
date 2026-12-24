"use client";

import { useEffect } from "react";
import { ReportView } from "@/components/report-tool";
import { ToolOutput, useToolRun } from "@/components/server-tool";
import { callTool } from "@/lib/call-tool";
import type { Report } from "@/lib/report";

export function MyIp() {
  const { state, start } = useToolRun<Report>((_, signal) => callTool("my-ip", {}, signal));
  useEffect(() => void start("your address"), [start]);
  return (
    <ToolOutput state={state} onRetry={start} verb="Reading" title={(report) => report.subject} filename={() => "telisik-my-ip.json"}>
      {(report) => <ReportView report={report} about="Telisik shows the address of this request and does not keep it. No other service is asked." />}
    </ToolOutput>
  );
}
