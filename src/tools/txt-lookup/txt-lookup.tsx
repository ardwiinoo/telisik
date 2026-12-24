"use client";

import { recordTool } from "@/components/record-tool";

export const TxtLookup = recordTool({
  slug: "txt-lookup",
  type: "TXT",
  example: "github.com",
  about: "Only records on this exact name are shown. DKIM and DMARC records have names of their own, such as _dmarc.example.com, which you can enter here too.",
});
