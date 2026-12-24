"use client";

import { textTool } from "@/components/text-tool";
import { formatJson } from "./format";

const example = '{"name":"Telisik","tools":[1,2,3],"id":12345678901234567890,"active":true}';

export const JsonFormatter = textTool({
  label: "JSON",
  modes: [
    { id: "two", label: "2 spaces", example },
    { id: "four", label: "4 spaces", example },
    { id: "tab", label: "Tabs", example },
    { id: "minify", label: "Minify", example },
  ],
  modesLabel: "Output",
  about: "Long numbers keep all their digits, and keys keep their order.",
  run: (text, { mode }) => formatJson(text, mode),
});
