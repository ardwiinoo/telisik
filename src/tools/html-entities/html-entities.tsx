"use client";

import { textTool } from "@/components/text-tool";
import { decodeEntities, encodeEntities } from "./entities";

export const HtmlEntities = textTool({
  label: "Input",
  modes: [
    { id: "encode", label: "Encode", example: '<a href="/menu">Kopi & teh</a>' },
    { id: "decode", label: "Decode", example: "&lt;b&gt;Caf&eacute;&lt;/b&gt; &copy; 2026" },
  ],
  about: "Decoded HTML is shown as text and never run.",
  run: (text, { mode }) => (mode === "encode" ? encodeEntities(text) : decodeEntities(text)),
});
