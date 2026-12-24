"use client";

import { textTool } from "@/components/text-tool";
import { signText } from "./sign";

const example = '{"event":"payment.success","id":7}';

export const Hmac = textTool({
  label: "Message",
  modes: [
    { id: "SHA-256", label: "SHA-256", example },
    { id: "SHA-1", label: "SHA-1", example },
    { id: "SHA-384", label: "SHA-384", example },
    { id: "SHA-512", label: "SHA-512", example },
  ],
  modesLabel: "Algorithm",
  extra: { label: "Key", example: "my-webhook-secret" },
  hint: "Every space and line break counts.",
  about: "The key is read as text. A key written in hexadecimal or Base64 is not decoded first.",
  run: signText,
});
