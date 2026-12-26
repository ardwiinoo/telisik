import { judgeSigns, type Sign } from "@/lib/signs";
import type { Judgement } from "@/lib/verdict";

const ADVICE = {
  high: "Do not click, install, pay or send a code. Look the number up below, and report it.",
  medium: "Look the number up below. Ask the person or company through a number you already had before you do anything.",
  low: "",
};

/**
 * Judges the message, never the number: Telisik knows nothing about it. So a message without signs is
 * not a good result either, because the reports were not looked at. Null means that there was no message.
 */
export function judge(signs: Sign[] | null): Judgement {
  if (!signs)
    return {
      level: "neutral",
      title: "The number is written correctly",
      reasons: ["That says nothing about who uses it.", "There was no message to read."],
      advice: "Look it up below. Add the message to have it checked for signs of a scam.",
    };
  return judgeSigns(signs, ADVICE, ["Reports about the number were not checked"]);
}
