import { levelFrom, type Judgement } from "@/lib/verdict";
import { METHODS, type Analysis } from "./analyze";

const FAILED = ["fail", "softfail"];

/** DMARC decides whether the sender is real. Forwarding breaks SPF or DKIM of honest mail, which DMARC allows for. */
export function judgeHeaders({ authentication: { results }, warnings }: Pick<Analysis, "authentication" | "warnings">): Judgement {
  const failed = METHODS.some((method) => FAILED.includes(results[method] ?? ""));
  const missing = METHODS.filter((method) => results[method] !== "pass" && !FAILED.includes(results[method] ?? ""));
  const level = levelFrom({ danger: failed && results.dmarc !== "pass", caution: failed || missing.length > 0 || warnings.length > 0 });
  const names = missing.map((method) => method.toUpperCase()).join(", ");
  const reasons = [...warnings, ...(missing.length > 0 ? [`There is no passed result for ${names}, so that says nothing about the sender.`] : [])];
  if (level === "danger") return { level, title: "The check of the sender failed", reasons, advice: "Do not click, reply or pay. Contact the sender another way. These are signs, not proof, because forwarding can also break a check." };
  if (level === "caution") return { level, title: warnings.length > 0 ? "Something does not fit" : "The sender was not fully checked", reasons, advice: "Contact the sender another way before you do what the email asks." };
  return { level, title: "The sender passed every check", reasons: ["SPF, DKIM and DMARC passed", "The addresses belong together"], advice: "Read the domain of the sender letter by letter. This is no guarantee, because a scammer can send from a domain of their own that passes every check." };
}
