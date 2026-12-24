"use client";

import { reportTool } from "@/components/report-tool";

export const UpOrDown = reportTool({
  slug: "up-or-down",
  field: "url",
  example: "example.com",
  verb: "Visiting",
  about: "Asked once from Telisik's server, not watched over time.",
});
