import type { ZxcvbnResult } from "@zxcvbn-ts/core";

/** Loads the estimator with English and Indonesian dictionaries, about a megabyte. */
export async function loadEstimator() {
  const [{ ZxcvbnFactory }, common, english, indonesian] = await Promise.all([import("@zxcvbn-ts/core"), import("@zxcvbn-ts/language-common"), import("@zxcvbn-ts/language-en"), import("@zxcvbn-ts/language-id")]);
  const estimator = new ZxcvbnFactory({
    translations: english.translations,
    graphs: common.adjacencyGraphs,
    dictionary: { ...common.dictionary, ...english.dictionary, ...indonesian.dictionary },
  });
  return (password: string) => describe(estimator.check(password.slice(0, 256)));
}

export type Strength = {
  tone: "danger" | "accent" | "neutral";
  title: string;
  text: string;
  /** How long guessing takes, for the usual kinds of attack. */
  times: { label: string; value: string }[];
  /** Parts that are easy to guess. */
  parts: { value: string; note: string }[];
  advice: string[];
};

const RATINGS: Pick<Strength, "tone" | "title" | "text">[] = [
  { tone: "danger", title: "Very weak", text: "One of the first guesses. Do not use it anywhere." },
  { tone: "danger", title: "Weak", text: "Guessed within seconds once a site is hacked." },
  { tone: "danger", title: "Not strong enough", text: "It holds only while a site limits the number of attempts." },
  { tone: "neutral", title: "Reasonable", text: "Fine for unimportant accounts, not for email or a bank." },
  { tone: "accent", title: "Strong", text: "Guessing it takes too long to be worth it, as long as you use it for one account only." },
];

function noteFor(match: ZxcvbnResult["sequence"][number]): string | null {
  const facts = match as unknown as { pattern: string; dictionaryName?: string; matchedWord?: string; l33t?: boolean; reversed?: boolean };
  switch (facts.pattern) {
    case "dictionary": {
      const name = facts.dictionaryName ?? "";
      const kind = /^passwords/.test(name) ? "a common password" : /names?-/.test(name) ? "a name" : /-id$/.test(name) ? "an Indonesian word" : "a common word";
      const hidden = match.token.toLowerCase() !== facts.matchedWord ? `, for "${facts.matchedWord}"` : "";
      return `${kind}${hidden}${facts.reversed ? ", backwards" : ""}`;
    }
    case "spatial": return "keys next to each other";
    case "repeat": return "a repetition";
    case "sequence": return "a sequence";
    case "date": return "a date";
    case "regex": return "a year";
    default: return null;
  }
}

function describe({ score, crackTimes, feedback, sequence }: ZxcvbnResult): Strength {
  return {
    ...RATINGS[score],
    times: [
      { label: "On a site with a limit, 100 an hour", value: crackTimes.onlineThrottlingXPerHour.display },
      { label: "On a site without a limit", value: crackTimes.onlineNoThrottlingXPerSecond.display },
      { label: "From a stolen database, well protected", value: crackTimes.offlineSlowHashingXPerSecond.display },
      { label: "From a stolen database, badly protected", value: crackTimes.offlineFastHashingXPerSecond.display },
    ],
    parts: sequence.flatMap((match) => {
      const note = noteFor(match);
      return note ? [{ value: match.token, note }] : [];
    }),
    advice: [feedback.warning, ...feedback.suggestions].filter((line): line is string => Boolean(line)),
  };
}
