"use client";

import { useEffect, useState } from "react";
import { CheckBox } from "@/components/form";
import { Button } from "@/components/ui/button";
import { VerdictAura } from "@/components/verdict-aura";
import { LEVEL_LABELS, LEVELS, type Level } from "@/lib/verdict";

const EXAMPLES: Record<Level, { title: string; reasons: string[]; advice?: string }> = {
  neutral: { title: "example.com answers from 2 addresses", reasons: ["Its DNS is run by Cloudflare", "It receives no email"] },
  safe: { title: "Nothing suspicious was found on this page", reasons: ["No known phishing or malware", "It does not imitate a brand"], advice: "You can go on, but this is no guarantee. Still check the address before you enter a password." },
  caution: { title: "This domain is 12 days old", reasons: ["Registered on 12 Dec 2026", "Scam sites are often new"], advice: "Do not pay or log in until you have confirmed the address through the official app or site." },
  danger: { title: "This page is known for phishing", reasons: ["Marked as malicious by urlscan.io", "It imitates the login page of a bank"], advice: "Close it. If you entered a password or OTP, call your bank and change the password now." },
  failed: { title: "The scan did not finish", reasons: ["urlscan.io took too long to answer"], advice: "This says nothing about the link. Try again in a few minutes, and treat it as unknown until then." },
};
const LOADING_MS = 2_500;

export function VerdictPreview() {
  const [run, setRun] = useState<{ level: Level; isLoading: boolean }>({ level: "danger", isLoading: false });
  const [isGrey, setIsGrey] = useState(false);

  useEffect(() => {
    if (!run.isLoading) return;
    const timer = setTimeout(() => setRun(({ level }) => ({ level, isLoading: false })), LOADING_MS);
    return () => clearTimeout(timer);
  }, [run]);

  return (
    <div className={isGrey ? "grayscale" : undefined}>
      <h1 className="text-2xl font-semibold tracking-tight">Preview of the verdicts</h1>
      <p className="mt-1 text-muted-foreground">Made-up examples. No tool uses this yet.</p>
      <div className="mt-4">
        <CheckBox label="Show without colour" checked={isGrey} onChange={setIsGrey} />
      </div>

      <h2 className="mt-8 font-semibold">From loading to result</h2>
      <div className="mt-3 mb-14 flex flex-wrap gap-2">
        {LEVELS.map((level) => (
          <Button key={level} variant="outline" className="h-10" aria-pressed={run.level === level} onClick={() => setRun({ level, isLoading: true })}>
            {LEVEL_LABELS[level]}
          </Button>
        ))}
      </div>
      <div className="min-h-64">{run.isLoading ? <VerdictAura loading="Checking the link" /> : <VerdictAura level={run.level} {...EXAMPLES[run.level]} />}</div>

      <h2 className="mt-24 mb-14 font-semibold">All five levels</h2>
      <div className="space-y-24">
        {LEVELS.map((level) => (
          <VerdictAura key={level} level={level} {...EXAMPLES[level]} />
        ))}
      </div>
    </div>
  );
}
