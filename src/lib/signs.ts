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

const MAX_SENTENCE = 600;

/** Sentences, cut again where a contrast starts: "free of charge, only transfer the uniform fee". */
export function splitSentences(text: string): string[] {
  return text
    .split(/\n+|(?<!\brp\.)(?<=[.!?;])\s+|,?\s+(?=(?:tetapi|tapi|namun|hanya|cuma|kecuali|but|however|except|only)\b)/i)
    .map((sentence) => sentence.trim().slice(0, MAX_SENTENCE))
    .filter(Boolean);
}
