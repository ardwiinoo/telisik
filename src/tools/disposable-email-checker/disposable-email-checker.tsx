"use client";

import { textTool } from "@/components/text-tool";
import { checkAddresses, LIST_DATE } from "./disposable";

export const DisposableEmailChecker = textTool({
  label: "Email addresses or domains",
  modes: [{ id: "check", label: "Check", example: "budi@mailinator.com\nbudi@gmail.com" }],
  hint: "One per line.",
  about: `The list is part of this page, so the addresses stay in your browser. It is the public list of the project disposable-email-domains, as of ${LIST_DATE}. A throwaway address is no crime: many people use one against spam.`,
  run: checkAddresses,
});
