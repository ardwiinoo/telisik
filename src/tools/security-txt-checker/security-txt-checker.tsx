"use client";

import { reportTool } from "@/components/report-tool";

export const SecurityTxtChecker = reportTool({
  slug: "security-txt-checker",
  field: "domain",
  example: "google.com",
  about: "The rules are in RFC 9116.",
});
