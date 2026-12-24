"use client";

import { textTool } from "@/components/text-tool";
import { decodeDigits, encodeText } from "./convert";

export const HexBinary = textTool({
  label: "Input",
  modes: [
    { id: "encode", label: "From text", example: "Telisik" },
    { id: "hex", label: "From hexadecimal", example: "54 65 6c 69 73 69 6b" },
    { id: "binary", label: "From binary", example: "01001000 01100001 01101100 01101111" },
  ],
  modesLabel: "Convert",
  about: "Text is read and written as UTF-8. Spaces, commas, colons and 0x between bytes are ignored.",
  run: (text, { mode }) => (mode === "encode" ? encodeText(text) : decodeDigits(text, mode)),
});
