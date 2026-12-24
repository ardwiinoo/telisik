import { formatTime, plural } from "@/lib/format";
import { levelFrom, type Judgement } from "@/lib/verdict";
import { REPORT_DAYS, type IpReputation } from "./types";

const ABUSE_SCORE = 50;

export function judgeReputation({ score, reports, reporters, lastReportedAt }: Pick<IpReputation, "score" | "reports" | "reporters" | "lastReportedAt">): Judgement {
  const level = levelFrom({ danger: score >= ABUSE_SCORE, caution: score > 0 || reports > 0 });
  const reasons = [
    `Abuse score ${score} of 100`,
    reports > 0 ? `${plural(reports, "report")} from ${plural(reporters, "reporter")} in ${REPORT_DAYS} days` : `Nobody reported it in the last ${REPORT_DAYS} days`,
    ...(lastReportedAt ? [`Last reported on ${formatTime(lastReportedAt)}`] : []),
  ];
  if (level === "danger") return { level, title: "Likely used for abuse", reasons, advice: "If you run a server, blocking it is reasonable. If it is your own address, look for an infected device." };
  if (level === "caution") return { level, title: "There are some reports", reasons, advice: "Look at when they were made. Shared and home addresses often get a few by mistake or from an earlier user." };
  return { level, title: "No reports", reasons, advice: "Nothing to do now. This is no guarantee, because abuse is not always reported." };
}
