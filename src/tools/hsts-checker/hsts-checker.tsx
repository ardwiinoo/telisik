"use client";

import { reportTool } from "@/components/report-tool";

export const HstsChecker = reportTool({
  slug: "hsts-checker",
  field: "domain",
  example: "github.com",
  about: "HSTS is a rule that a site gives to browsers: only come back over HTTPS.",
});
