"use client";

import { reportTool } from "@/components/report-tool";

export const SslChecker = reportTool({
  slug: "ssl-checker",
  field: "domain",
  risk: true,
  example: "github.com",
  verb: "Reading the certificate of",
  about: "Trust is judged with the list of issuers that comes with Node.js, which follows the one of Firefox. Whether the certificate was withdrawn is not checked.",
});
