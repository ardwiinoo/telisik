"use client";

import { textTool } from "@/components/text-tool";
import { decodeBase64, encodeBase64 } from "./codec";

export const Base64 = textTool({
  label: "Input",
  modes: [
    { id: "encode", label: "Encode", example: "Selamat pagi, dunia" },
    { id: "decode", label: "Decode", example: "U2VsYW1hdCBwYWdpLCBkdW5pYQ==" },
  ],
  about: "Base64 is not encryption. Anyone can decode it.",
  run: (text, { mode }) => (mode === "encode" ? encodeBase64(text) : decodeBase64(text)),
});
