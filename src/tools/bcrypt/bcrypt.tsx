"use client";

import { textTool } from "@/components/text-tool";
import { checkPassword, DEFAULT_COST, hashPassword } from "./hash";

export const Bcrypt = textTool({
  label: "Password",
  modes: [
    { id: "hash", label: "Hash a password", example: "correct horse battery staple" },
    { id: "check", label: "Check a password", example: "U*U" },
  ],
  modesLabel: "What to do",
  extra: (mode) =>
    mode === "hash"
      ? { label: `Cost, 4 to 14 (${DEFAULT_COST} if empty)`, example: String(DEFAULT_COST) }
      : { label: "Bcrypt hash", example: "$2a$05$CCCCCCCCCCCCCCCCCCCCC.E5YPO9kmyuRGyh0XouQYb4YMJKvyOeW" },
  extraLast: true,
  singleLine: true,
  button: "Run",
  about: "The same password gives a different hash every time, because each has its own random salt. A higher cost makes guessing slower.",
  run: (text, { mode, extra }) => (mode === "hash" ? hashPassword(text, extra) : checkPassword(text, extra)),
});
