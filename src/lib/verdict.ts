/** How serious a result is. "failed" is never a good result: it says that nothing is known. */
export const LEVELS = ["neutral", "safe", "caution", "danger", "failed"] as const;
export type Level = (typeof LEVELS)[number];

export type Verdict = {
  level: Level;
  /** What the level is based on, the most important first. */
  reasons: string[];
};

export const LEVEL_LABELS: Record<Level, string> = {
  neutral: "Info",
  safe: "No signs of danger",
  caution: "Needs a look",
  danger: "High risk",
  failed: "Could not be checked",
};
