"use client";

import { recordTool } from "@/components/record-tool";

export const NsLookup = recordTool({
  slug: "ns-lookup",
  type: "NS",
  example: "detik.com",
  about: "Name servers hold all other DNS records. A change here can take up to two days to reach everyone.",
});
