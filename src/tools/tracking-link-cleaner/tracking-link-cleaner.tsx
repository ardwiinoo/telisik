"use client";

import { textTool } from "@/components/text-tool";
import { cleanText } from "./clean";

export const TrackingLinkCleaner = textTool({
  label: "Link, or text with links",
  modes: [{ id: "clean", label: "Clean", example: "https://www.example.com/sepatu?id=42&utm_source=instagram&utm_medium=story&fbclid=IwAR0abc" }],
  about: "Links are not opened. A short link hides its trackers, so open it with Short Link Expander first.",
  run: cleanText,
});
