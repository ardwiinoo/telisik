import { levelFrom, type Judgement } from "@/lib/verdict";
import type { HashResult } from "./types";

/** Fewer can be a false alarm, which is common for small or new programs. */
const SURE_ENGINES = 3;

export function judgeHash(result: HashResult): Judgement {
  if (result.status === "unknown")
    return {
      level: "caution", title: "Never seen before",
      reasons: ["VirusTotal does not know this file. Your own documents are unknown too, and so is brand new malware."],
      advice: "Do not open a program from someone you do not trust.",
    };
  const { flagged, engines, threat } = result;
  if (engines === 0) return { level: "failed", title: "No scanner gave an opinion", reasons: ["VirusTotal knows this file, but has no results for it."], advice: "Treat it as unknown. Open it only when you know where it came from." };
  const level = levelFrom({ danger: flagged >= SURE_ENGINES, caution: flagged > 0 });
  const reasons = [`${flagged} of ${engines} antivirus engines flag it`, ...(threat ? [`Known as ${threat}`] : [])];
  if (level === "danger") return { level, title: "This file is known as malware", reasons, advice: "Do not open it. Delete it, and scan your device if you already did open it." };
  if (level === "caution") return { level, title: "A few engines flag this file", reasons, advice: "Do not open it until you are sure where it came from. It can be a false alarm, which is common for small or new programs." };
  return { level, title: "No engine flags this file", reasons, advice: "Open it only when you know where it came from. This is no guarantee, because new malware is often not recognised yet." };
}
