"use client";

import { textTool } from "@/components/text-tool";
import { hashText } from "./hash";

export const TextHash = textTool({
  label: "Text",
  modes: [{ id: "hash", label: "Hash", example: "The quick brown fox jumps over the lazy dog" }],
  hint: "Every space and line break counts.",
  about: "MD5 and SHA-1 are broken: use them only to compare old checksums. None of these suits storing passwords, because they are too fast to guess.",
  run: hashText,
});
