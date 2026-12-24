"use client";

import { textTool } from "@/components/text-tool";
import { rot13 } from "./rotate";

export const Rot13 = textTool({
  label: "Text",
  modes: [{ id: "rot13", label: "ROT13", example: "Uryyb, qhavn" }],
  hint: "The same step encodes and decodes.",
  about: "ROT13 only hides text from a quick look. It is not encryption.",
  run: rot13,
});
