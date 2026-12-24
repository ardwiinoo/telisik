"use client";

import { recordTool } from "@/components/record-tool";

export const MxLookup = recordTool({
  slug: "mx-lookup",
  type: "MX",
  example: "github.com",
  about: "Senders try the lowest number first. The TTL is how long others may keep this answer.",
});
