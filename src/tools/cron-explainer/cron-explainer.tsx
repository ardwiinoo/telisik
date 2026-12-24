"use client";

import { textTool } from "@/components/text-tool";
import { explainCron } from "./cron";

export const CronExplainer = textTool({
  label: "Cron schedule",
  modes: [
    { id: "device", label: "Your device", example: "30 8 * * 1-5" },
    { id: "utc", label: "UTC", example: "30 8 * * 1-5" },
  ],
  modesLabel: "Time zone",
  singleLine: true,
  hint: "Minute, hour, day of the month, month, day of the week.",
  about: "Cron follows the time zone of the server it runs on, which is often UTC.",
  run: (text, { mode }) => explainCron(text, mode),
});
