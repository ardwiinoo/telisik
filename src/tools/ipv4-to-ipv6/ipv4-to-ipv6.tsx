"use client";

import { textTool } from "@/components/text-tool";
import { convertAddress } from "./forms";

export const Ipv4ToIpv6 = textTool({
  label: "IP address",
  modes: [{ id: "auto", label: "Automatic", example: "1.2.3.4" }],
  singleLine: true,
  hint: "An IPv6 form is turned back into IPv4.",
  about: "These forms carry an IPv4 address inside IPv6. They are not the IPv6 address of a website or device: that one is assigned separately, and DNS Lookup shows it as an AAAA record.",
  run: convertAddress,
});
