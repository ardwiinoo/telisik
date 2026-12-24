"use client";

import { reportTool } from "@/components/report-tool";

export const CompressionChecker = reportTool({
  slug: "compression-checker",
  field: "url",
  example: "https://en.wikipedia.org/wiki/Main_Page",
  about: "Only the address you entered is measured. Scripts and styles are files of their own, so enter their address to check them.",
});
