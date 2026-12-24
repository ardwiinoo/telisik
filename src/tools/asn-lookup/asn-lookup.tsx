"use client";

import { reportTool } from "@/components/report-tool";
import { INVALID_NETWORK, parseNetwork } from "@/lib/asn";

export const AsnLookup = reportTool({
  slug: "asn-lookup",
  field: "network",
  label: "IP address or network number",
  parse: parseNetwork,
  invalid: INVALID_NETWORK,
  example: "8.8.8.8",
  button: "Look up",
  verb: "Looking up",
  waiting: "The blocks of a large network can take up to 20 seconds.",
  about: "The country is where the network is registered, not where the device is.",
});
