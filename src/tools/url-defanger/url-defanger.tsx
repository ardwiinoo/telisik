"use client";

import { textTool } from "@/components/text-tool";
import { defang, restore } from "./defang";

export const UrlDefanger = textTool({
  label: "Text with links or addresses",
  modes: [
    { id: "defang", label: "Defang", example: "Phishing page at https://login.example.com/verify, sent by admin@example.net from 203.0.113.7" },
    { id: "restore", label: "Restore", example: "hxxps://login[.]example[.]com/verify" },
  ],
  about: "Defanged links cannot be opened by accident, which makes them safe to share in reports and chats.",
  run: (text, { mode }) => (mode === "defang" ? defang(text) : restore(text)),
});
