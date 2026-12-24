"use client";

import { textTool } from "@/components/text-tool";
import { calculateSubnet } from "./subnet";

export const SubnetCalculator = textTool({
  label: "Network",
  modes: [{ id: "auto", label: "Automatic", example: "192.168.1.10/24" }],
  extra: { label: "Split into networks of this size (optional)", example: "/26" },
  extraLast: true,
  singleLine: true,
  hint: "An address with /24 or a mask such as 255.255.255.0. IPv6 works too.",
  about: "In IPv4 the first address names the network and the last one reaches all devices, so neither can be given to a device.",
  filename: "telisik-subnets",
  run: calculateSubnet,
});
