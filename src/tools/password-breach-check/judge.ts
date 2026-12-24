import type { Judgement } from "@/lib/verdict";

export function judgeCount(count: number): Judgement {
  if (count > 0)
    return {
      level: "danger", title: `Seen ${count.toLocaleString("en-US")} ${count === 1 ? "time" : "times"} in known breaches`,
      reasons: ["Attackers try leaked passwords first"],
      advice: "Stop using this password everywhere. Choose a different one for each account and turn on two-step verification.",
    };
  return {
    level: "safe", title: "Not found in known breaches",
    reasons: ["It is not in the collection of Pwned Passwords"],
    advice: "Use it for one account only. This does not make it a strong password: a short or common one can still be guessed, and new breaches keep appearing.",
  };
}
