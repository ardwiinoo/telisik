"use client";

import { textTool } from "@/components/text-tool";
import { InputError } from "@/lib/text-tool";
import { compare } from "./diff";

const example = "Kopi susu 18.000\nTeh manis 8.000\nRoti bakar 15.000";

export const TextDiff = textTool({
  label: "Original text",
  modes: [
    { id: "exact", label: "Exactly", example },
    { id: "spaces", label: "Ignore spaces", example },
  ],
  modesLabel: "Compare",
  extra: { label: "Changed text", example: "Kopi susu 20.000\nTeh manis 8.000\nRoti bakar 15.000\nPisang goreng 12.000", multiline: true },
  extraLast: true,
  about: "Compares line by line. Lines with + are only in the changed text, lines with - only in the original.",
  run: (text, { mode, extra }) => {
    if (!extra) throw new InputError("Now paste the changed text.");
    return compare(text, extra, mode);
  },
});
