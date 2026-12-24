"use client";

import { CheckIcon, CopyIcon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const LABEL = { idle: "Copy", copied: "Copied", failed: "Copy failed" };
const ICON = { idle: CopyIcon, copied: CheckIcon, failed: XIcon };

/** `what` tells screen readers which value is copied. */
export function CopyButton({ value, what }: { value: string; what: string }) {
  const [state, setState] = useState<keyof typeof LABEL>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2_000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  const Icon = ICON[state];
  return (
    <Button variant="ghost" size="sm" onClick={copy} className="text-muted-foreground">
      <Icon aria-hidden className={state === "copied" ? "text-primary" : undefined} />
      <span aria-live="polite">{LABEL[state]}</span>
      <span className="sr-only">{what}</span>
    </Button>
  );
}
