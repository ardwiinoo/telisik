import type { ReactNode } from "react";
import { Notice, ResultSection } from "@/components/result";
import type { Risk, Sign } from "@/lib/signs";

const TONES: Record<Risk, { tone: "danger" | "accent" | "neutral"; title: string }> = {
  high: { tone: "danger", title: "High risk" },
  medium: { tone: "accent", title: "Medium risk" },
  low: { tone: "neutral", title: "Low risk" },
};
const STRENGTH = { strong: "Strong sign", medium: "Medium sign", weak: "Weak sign" };

export const RiskNotice = ({ risk, advice }: { risk: Risk; advice: Record<Risk, string> }) => <Notice {...TONES[risk]}>{advice[risk]}</Notice>;

/** What a rating is based on, with the matching parts of the text. */
export function SignList({ signs, quote = (_, text) => text }: { signs: Sign[]; quote?: (sign: Sign, text: string) => ReactNode }) {
  if (signs.length === 0) return null;
  return (
    <ResultSection title="Why">
      <ul className="divide-y border-y">
        {signs.map((sign) => (
          <li key={sign.id} className="py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 className="font-medium">{sign.title}</h3>
              <span className={`text-sm ${sign.strength === "strong" ? "text-destructive" : "text-muted-foreground"}`}>{STRENGTH[sign.strength]}</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{sign.detail}</p>
            {sign.quotes.map((text) => (
              <p key={text} className="mt-1 font-mono text-sm wrap-anywhere">
                {quote(sign, text)}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </ResultSection>
  );
}
