"use client";

import { reportTool } from "@/components/report-tool";
import { INVALID_IPV4, parseIpv4 } from "@/lib/ip";

export const EmailBlocklistChecker = reportTool({
  slug: "email-blocklist-checker",
  field: "ip",
  risk: true,
  label: "IPv4 address of the mail server",
  parse: parseIpv4,
  invalid: INVALID_IPV4,
  example: "8.8.8.8",
  hint: "The address that sends the mail. MX Lookup shows the servers that receive it, which can be others.",
  about: "Lists that refuse public DNS services, such as Spamhaus, cannot be checked here.",
});
