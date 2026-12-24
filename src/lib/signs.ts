import type { Judgement, Level } from "@/lib/verdict";

export type Strength = "strong" | "medium" | "weak";
export type Risk = "low" | "medium" | "high";
export type Sign = {
  id: string;
  strength: Strength;
  title: string;
  /** Why it matters and what to do about it. */
  detail: string;
  /** The parts of the text it is based on. */
  quotes: string[];
};

const ORDER: Strength[] = ["strong", "medium", "weak"];
export const strongestFirst = (signs: Sign[]) => signs.sort((a, b) => ORDER.indexOf(a.strength) - ORDER.indexOf(b.strength));

export function rate(signs: Pick<Sign, "strength">[]): Risk {
  const count = (strength: Strength) => signs.filter((sign) => sign.strength === strength).length;
  if (count("strong") > 0 || count("medium") > 1) return "high";
  // Two weak signs, such as Gmail and WhatsApp, are normal for a small shop.
  return count("medium") > 0 || count("weak") > 2 ? "medium" : "low";
}

const LEVEL_OF: Record<Risk, Level> = { high: "danger", medium: "caution", low: "safe" };
const TITLES: Record<Risk, string> = { high: "This has strong signs of a scam", medium: "Something here needs an explanation", low: "No known pattern of a scam was found" };
const MAX_REASONS = 4;

/** `unchecked` says what could not be looked up. Without it a result may be less good than it seems. */
export function judgeSigns(signs: Sign[], advice: Record<Risk, string>, unchecked: string[] = []): Judgement {
  const risk = rate(signs);
  const found = strongestFirst([...signs]).slice(0, MAX_REASONS).map(({ title }) => title);
  const left = signs.length - found.length;
  const reasons = [...found, ...(left > 0 ? [`${left} more below`] : []), ...unchecked];
  if (risk === "low" && unchecked.length > 0) return { level: "caution", title: "Not everything could be checked", reasons, advice: advice.medium };
  return {
    level: LEVEL_OF[risk],
    title: risk === "low" && signs.length > 0 ? "Only weak signs were found" : TITLES[risk],
    reasons: reasons.length > 0 ? reasons : ["None of the rules for common tricks matched."],
    advice: advice[risk],
  };
}

const MAX_SENTENCE = 600;

/** Sentences, cut again where a contrast starts: "free of charge, only transfer the uniform fee". */
export function splitSentences(text: string): string[] {
  return text
    .split(/\n+|(?<!\brp\.)(?<=[.!?;])\s+|,?\s+(?=(?:tetapi|tapi|namun|hanya|cuma|kecuali|but|however|except|only)\b)/i)
    .map((sentence) => sentence.trim().slice(0, MAX_SENTENCE))
    .filter(Boolean);
}
