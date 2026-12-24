"use client";

import { textTool } from "@/components/text-tool";
import { extract } from "./extract";

const example = `203.0.113.7 - - [24/Dec/2026:10:00:01 +0000] "GET /login HTTP/1.1" 200 512 "https://example.com/"
203.0.113.7 - - [24/Dec/2026:10:00:04 +0000] "POST /login HTTP/1.1" 401 87 "https://example.com/login"
198.51.100.2 - - [24/Dec/2026:10:02:30 +0000] "GET / HTTP/1.1" 200 1043 "-"
mail: rejected message from billing@example.net to admin@example.com
alert: hxxps://login[.]example[.]net/verify`;

export const LogExtractor = textTool({
  label: "Log or other text",
  modes: [{ id: "extract", label: "Extract", example }],
  hint: "Defanged addresses such as hxxps://example[.]com are read too.",
  filename: "telisik-extracted",
  run: extract,
});
