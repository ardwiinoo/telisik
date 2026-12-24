"use client";

import { reportTool } from "@/components/report-tool";

export const RobotsTxtChecker = reportTool({
  slug: "robots-txt-checker",
  field: "url",
  example: "https://github.com/search",
  hint: "Add a path to test that page.",
  about: "robots.txt is a request. Honest crawlers follow it, others do not, so it protects nothing. It also shows everyone which paths you would rather hide.",
});
