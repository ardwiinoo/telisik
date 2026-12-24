import { levelFrom, type Judgement } from "@/lib/verdict";
import type { ScanResult } from "./types";

export function judgeScan(result: ScanResult): Judgement {
  if (result.status === "slow")
    return { level: "failed", title: "Still scanning", reasons: ["This site takes longer than usual."], advice: "Open the report below in a minute. It fills in once the scan is done. Until then, treat the link as unknown." };
  const { malicious, brands, score, categories } = result.report;
  const level = levelFrom({ danger: malicious, caution: brands.length > 0 || score > 0 });
  const reasons = [
    ...(malicious ? ["urlscan.io marks it as malicious"] : []),
    ...(brands.length > 0 ? [`It looks like a page of ${brands.join(", ")}`] : []),
    ...(malicious && categories.length > 0 ? [`Kind of threat: ${categories.join(", ")}`] : []),
    ...(score > 0 ? [`Threat score ${score} of 100`] : []),
  ];
  if (level === "danger") return { level, title: "This link looks malicious", reasons, advice: "Do not open it. If you entered a password there, change it now, everywhere you use it." };
  if (level === "caution") return { level, title: "This link needs a closer look", reasons, advice: "Compare the final address with the official one, letter by letter. Enter nothing there until you are sure." };
  return { level, title: "No threat found", reasons: ["urlscan.io does not mark it, and it imitates no brand that it knows"], advice: "Check the final address and the screenshot too. This is no guarantee, because new scam pages are often not recognised yet." };
}
