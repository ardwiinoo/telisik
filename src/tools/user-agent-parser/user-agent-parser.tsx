"use client";

import { textTool } from "@/components/text-tool";
import { parseUserAgent } from "./parse";

export const UserAgentParser = textTool({
  label: "User agent",
  modes: [{ id: "parse", label: "Read", example: "Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0.0.0 Mobile Safari/537.36" }],
  own: { label: "Use my browser's", get: () => navigator.userAgent },
  about: "A user agent is only a claim. Any program can send any text.",
  run: (text) => parseUserAgent(text),
});
