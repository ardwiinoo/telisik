"use client";

import { textTool } from "@/components/text-tool";
import { jsonToCsv } from "./convert";

const example = '[{"name":"Budi","address":{"city":"Bandung"},"orders":3},{"name":"Sari","email":"sari@example.com"}]';

export const JsonToCsv = textTool({
  label: "JSON, a list of objects",
  modes: [
    { id: "comma", label: "Comma", example },
    { id: "semicolon", label: "Semicolon", example },
    { id: "tab", label: "Tab", example },
  ],
  modesLabel: "Separator",
  about: "Excel expects semicolons when the device is set to Indonesian. Tabs suit pasting into a spreadsheet.",
  run: (text, { mode }) => jsonToCsv(text, mode),
});
