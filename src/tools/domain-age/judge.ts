import { failedCheck, levelFrom, type Judgement } from "@/lib/verdict";
import { ageInDays, type WhoisResult } from "@/tools/whois/types";
import { exactAge } from "./age";

const NEW_DAYS = 30;
const YOUNG_DAYS = 365;
const ADVICE = "Look for other signs, such as a missing address or prices that are too good.";

export function judgeAge(result: WhoisResult, now = new Date()): Judgement {
  if (result.status === "not_registered") return { level: "neutral", title: "Not registered", reasons: ["The registry does not know this domain, so it has no age"], advice: "Check the spelling." };
  if (result.status === "no_rdap") return { ...failedCheck(`The registry of .${result.ending} does not offer registration dates in a form this tool can read.`), title: "Age unknown", advice: ADVICE };
  const { registeredAt } = result.registration;
  const days = registeredAt === null ? -1 : ageInDays(registeredAt, now.getTime());
  if (registeredAt === null || days < 0) return { ...failedCheck("The registry answered, but does not publish when this domain was registered."), title: "Age unknown", advice: ADVICE };

  const level = levelFrom({ danger: days < NEW_DAYS, caution: days < YOUNG_DAYS });
  const title = `${exactAge(registeredAt, now)} old`;
  if (level === "danger") return { level, title, reasons: ["It is younger than 30 days. Scam sites often use new domains, because old ones get blocked"], advice: "Do not pay or log in there if it claims to be a well-known company. A new domain alone proves nothing, so check other signs too." };
  if (level === "caution") return { level, title, reasons: ["It is less than a year old. Honest new businesses look the same"], advice: "Check other signs too, above all when the site says it has existed for years." };
  return { level, title, reasons: ["It has been registered for more than a year"], advice: "Still check who runs it. An old domain is a good sign but no guarantee, because old names are also bought or hacked." };
}
