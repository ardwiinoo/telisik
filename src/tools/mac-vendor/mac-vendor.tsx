"use client";

import { reportTool } from "@/components/report-tool";
import { INVALID_MAC, parseMac } from "./mac";

export const MacVendor = reportTool({
  slug: "mac-vendor",
  field: "mac",
  label: "MAC address",
  parse: parseMac,
  invalid: INVALID_MAC,
  example: "00:1B:63:84:45:E6",
  button: "Look up",
  verb: "Looking up",
  hint: "Your browser sends only the first nine digits, which name the maker. The rest numbers the device.",
  about: "From the public registry of IEEE.",
});
