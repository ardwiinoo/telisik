"use client";

import { reportTool } from "@/components/report-tool";

export const HttpHeaders = reportTool({
  slug: "http-headers",
  field: "url",
  example: "example.com",
  button: "Show",
  about: "Headers are the notes a server sends along with a page. Another visit can get slightly different ones.",
});
