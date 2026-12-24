/** How serious a result is. "failed" is never a good result: it says that nothing is known. */
export const LEVELS = ["neutral", "safe", "caution", "danger", "failed"] as const;
export type Level = (typeof LEVELS)[number];

export type Verdict = {
  level: Level;
  /** What the level is based on, the most important first. */
  reasons: string[];
};
/** A verdict as the user reads it. */
export type Judgement = Verdict & {
  /** The answer in one sentence. */
  title: string;
  /** What the user should do now. */
  advice?: string;
};
/** The conclusion of a tool that explains something but judges no risk. */
type Message = { tone?: "danger" | "accent" | "neutral"; title: string; text?: string };
export type Conclusion = (Message & { level?: undefined; reasons?: undefined; advice?: undefined }) | (Judgement & { tone?: undefined; text?: undefined });

export const LEVEL_LABELS: Record<Level, string> = {
  neutral: "Info",
  safe: "No signs of danger",
  caution: "Needs a look",
  danger: "High risk",
  failed: "Could not be checked",
};

/** For a service that is down, slow or refuses. */
export const failedCheck = (message: string): Judgement => ({
  level: "failed",
  title: "The check did not finish",
  reasons: [message],
  advice: "Treat it as unknown until the check works. A failed check says nothing good and nothing bad.",
});

/** A finding makes a result worse and never better, so the order of the checks does not matter. */
export function levelFrom({ danger, caution }: { danger?: boolean; caution?: boolean }): Level {
  return danger ? "danger" : caution ? "caution" : "safe";
}
