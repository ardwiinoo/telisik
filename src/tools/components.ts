import type { ComponentType } from "react";
import { DnsLookup } from "./dns-lookup/dns-lookup";

/** Page component of every available tool, by slug. */
export const TOOL_COMPONENTS: Record<string, ComponentType> = {
  "dns-lookup": DnsLookup,
};
