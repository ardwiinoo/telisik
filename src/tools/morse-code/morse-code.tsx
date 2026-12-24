"use client";

import { textTool } from "@/components/text-tool";
import { decodeMorse, encodeMorse } from "./morse";

export const MorseCode = textTool({
  label: "Input",
  modes: [
    { id: "encode", label: "To Morse", example: "Halo dunia" },
    { id: "decode", label: "From Morse", example: "... --- ..." },
  ],
  about: "International Morse code. It has no difference between capitals and small letters.",
  run: (text, { mode }) => (mode === "encode" ? encodeMorse(text) : decodeMorse(text)),
});
