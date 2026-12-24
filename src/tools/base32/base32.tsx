"use client";

import { textTool } from "@/components/text-tool";
import { decodeBase32, encodeBase32 } from "./codec";

export const Base32 = textTool({
  label: "Input",
  modes: [
    { id: "encode", label: "Encode", example: "Selamat pagi" },
    { id: "decode", label: "Decode", example: "KNSWYYLNMF2CA4DBM5UQ====" },
  ],
  about: "Base32 is not encryption. Anyone can decode it.",
  run: (text, { mode }) => (mode === "encode" ? encodeBase32(text) : decodeBase32(text)),
});
