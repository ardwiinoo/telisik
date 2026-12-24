"use client";

import { textTool } from "@/components/text-tool";
import { convertNames } from "./convert";

export const PunycodeConverter = textTool({
  label: "Domain names",
  modes: [{ id: "auto", label: "Automatic", example: "münchen.de\nxn--80ak6aa92e.com" }],
  hint: "One per line, in either form.",
  about: "DNS only knows plain letters, so international names are stored in a form that starts with xn--. A readable name can hide letters from another alphabet. Lookalike Characters points those out.",
  run: convertNames,
});
