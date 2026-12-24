"use client";

import { recordTool } from "@/components/record-tool";

export const CaaLookup = recordTool({
  slug: "caa-lookup",
  type: "CAA",
  example: "google.com",
  about: "CAA is checked when a certificate is made. Existing certificates keep working, and browsers do not look at it.",
});
