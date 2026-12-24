import type { ZxcvbnResult } from "@zxcvbn-ts/core";
import type { Judgement } from "@/lib/verdict";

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
  judgement: Judgement;
  /** How long guessing takes, for the usual kinds of attack. */
  times: { label: string; value: string }[];
  /** Parts that are easy to guess. */
  parts: { value: string; note: string }[];
  advice: string[];
};

const RATINGS: Judgement[] = [
  { level: "danger", title: "Very weak", reasons: ["It is one of the first guesses"], advice: "Do not use it anywhere." },
  { level: "danger", title: "Weak", reasons: ["It is guessed within seconds once a site is hacked"], advice: "Choose another one, and change it where you already use it." },
  { level: "caution", title: "Not strong enough", reasons: ["It holds only while a site limits the number of attempts"], advice: "Make it longer. A few unrelated words work well." },
  { level: "caution", title: "Reasonable", reasons: ["It resists a quick attack, but not a long one"], advice: "Use it for unimportant accounts only, not for email or a bank." },
  { level: "safe", title: "Strong", reasons: ["Guessing it takes too long to be worth it"], advice: "Use it for one account only. This is an estimate, not a guarantee, and it does not show whether the password has leaked." },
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
    judgement: RATINGS[score],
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
