"use client";

import { textTool } from "@/components/text-tool";
import { findLookalikes } from "./lookalikes";

export const LookalikeCharacters = textTool({
  label: "Text, domain or link",
  modes: [{ id: "find", label: "Find", example: "https://www.pаypal.com/login" }],
  hint: "Names that start with xn-- are decoded first.",
  about: "Covers imitations from Cyrillic, Greek and Armenian, styled letters and invisible characters.",
  run: findLookalikes,
});
