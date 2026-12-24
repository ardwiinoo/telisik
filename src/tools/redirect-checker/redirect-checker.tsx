"use client";

import { reportTool } from "@/components/report-tool";

export const RedirectChecker = reportTool({
  slug: "redirect-checker",
  field: "url",
  example: "http://github.com",
  verb: "Following",
  about: "Redirects made by a script inside a page are not followed.",
});
