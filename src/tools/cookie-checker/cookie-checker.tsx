"use client";

import { reportTool } from "@/components/report-tool";

export const CookieChecker = reportTool({
  slug: "cookie-checker",
  field: "url",
  risk: true,
  example: "https://www.google.com",
  about: "Only cookies that the server sets on a first visit. The values are not shown. Scripts on a page often set more in a browser.",
});
