import { failedCheck, levelFrom, type Judgement } from "@/lib/verdict";
import type { EmailAuthResult } from "./types";

type Checked = Extract<EmailAuthResult, { status: "checked" }>;
const TITLES = { rejected: "Forged mail is rejected", marked: "Forged mail is marked as spam", partly: "Some forged mail gets through", open: "Forged mail can still arrive" };
const DMARC = {
  rejected: "Receivers that follow DMARC refuse mail that pretends to come from this domain",
  marked: "Receivers that follow DMARC put mail that pretends to come from this domain in spam",
  partly: "The DMARC policy covers only part of the mail that pretends to come from this domain",
  open: "DMARC does not tell receivers to stop mail that pretends to come from this domain",
};

/** DMARC decides what happens to forged mail. A gap in SPF makes a good policy less good, but a good SPF record makes no bad policy better. */
export function judgeEmailAuth({ verdict, spf }: Pick<Checked, "verdict" | "spf">): Judgement {
  if (verdict === "unknown") return failedCheck("The DMARC record could not be fetched. Check again in a moment.");
  const spfGaps = spf.status === "failed" ? ["The SPF record could not be fetched"] : spf.problems.map((problem) => `SPF: ${problem}`);
  const isOpen = verdict === "open" || verdict === "partly";
  const level = levelFrom({ caution: isOpen || spfGaps.length > 0 });
  const reasons = [DMARC[verdict], ...spfGaps];
  const title = TITLES[verdict];
  if (isOpen)
    return {
      level, title, reasons,
      advice: verdict === "open" ? "Do not trust the sender's address alone. As the owner, publish a DMARC record at _dmarc with v=DMARC1; p=none; rua=mailto: and your address, then tighten the policy." : "Do not trust the sender's address alone. As the owner, raise pct to 100.",
    };
  if (level === "caution") return { level, title, reasons, advice: "As the owner, look at the SPF record below." };
  return { level, title, reasons: [...reasons, "SPF names the servers that may send"], advice: "Still read the sender's address letter by letter. This is no guarantee, because a similar name can be registered by anyone." };
}
