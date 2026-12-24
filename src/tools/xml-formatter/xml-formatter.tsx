"use client";

import { textTool } from "@/components/text-tool";
import { formatXml } from "./format";

const example = '<?xml version="1.0"?><order id="42"><customer>Budi</customer><items><item qty="2">Kopi</item><item qty="1">Teh</item></items></order>';

export const XmlFormatter = textTool({
  label: "XML",
  modes: [
    { id: "two", label: "2 spaces", example },
    { id: "four", label: "4 spaces", example },
    { id: "minify", label: "Minify", example },
  ],
  modesLabel: "Output",
  about: "Elements with text in them stay exactly as they are, because spaces there can matter. Nothing the XML refers to is loaded.",
  run: (text, { mode }) => formatXml(text, mode),
});
