"use client";

import { reportTool } from "@/components/report-tool";

export const ResponseTime = reportTool({
  slug: "response-time",
  field: "url",
  example: "example.com",
  button: "Measure",
  verb: "Measuring",
  waiting: "Telisik visits the page three times, one after another.",
  about: "Measured from Telisik's server. Visitors closer to or further from the website get other times. Only the page itself is loaded, without images and scripts.",
});
