"use client";

import { textTool } from "@/components/text-tool";
import { convertRanges } from "./cidr";

export const CidrConverter = textTool({
  label: "Blocks or ranges",
  modes: [{ id: "auto", label: "Automatic", example: "10.0.0.0/22\n192.168.1.10 - 192.168.1.40" }],
  hint: "One per line. A block becomes a range, and a range becomes blocks.",
  about: "A range becomes the fewest blocks that hold exactly its addresses, ready for a firewall. IPv6 works too.",
  filename: "telisik-ranges",
  run: convertRanges,
});
