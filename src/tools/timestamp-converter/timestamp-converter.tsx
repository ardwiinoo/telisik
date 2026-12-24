"use client";

import { textTool } from "@/components/text-tool";
import { convertTime } from "./convert";

export const TimestampConverter = textTool({
  label: "Unix time or date",
  modes: [{ id: "convert", label: "Convert", example: "1766534400" }],
  singleLine: true,
  own: { label: "Use the current time", get: () => String(Date.now()) },
  about: "The unit of Unix time follows from its number of digits. Dates may end in a time zone, such as Z, WIB or +07:00.",
  run: (text) => convertTime(text),
});
