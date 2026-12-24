import dynamic from "next/dynamic";
import type { ComponentType } from "react";

/** Page component of every available tool, by slug. Each one is downloaded only on its own page. */
export const TOOL_COMPONENTS: Record<string, ComponentType> = {
  "dns-lookup": dynamic(() => import("./dns-lookup/dns-lookup").then((m) => m.DnsLookup)),
};
