import { ToolError } from "@/lib/tool-error";
import { ageInDays, ageText, NEW_DOMAIN_DAYS, type WhoisResult } from "@/tools/whois/types";
import { checkAddresses, domainsToCheck, findAddresses } from "./address-rules";
import { checkText } from "./text-rules";
import type { DomainAge, Offer, OfferResult, Risk, Sign, Strength } from "./types";

const YOUNG_DAYS = 365;
const ORDER: Strength[] = ["strong", "medium", "weak"];

export function rate(signs: Pick<Sign, "strength">[]): Risk {
  const count = (strength: Strength) => signs.filter((sign) => sign.strength === strength).length;
  if (count("strong") > 0 || count("medium") > 1) return "high";
  // Two weak signs, such as Gmail and WhatsApp, are normal for a small shop.
  return count("medium") > 0 || count("weak") > 2 ? "medium" : "low";
}

type LookUp = (domain: string) => Promise<WhoisResult>;

async function findAge(domain: string, lookUp: LookUp): Promise<DomainAge> {
  try {
    const answer = await lookUp(domain);
    if (answer.status === "not_registered") return { domain, known: true, notRegistered: true };
    if (answer.status === "no_rdap") return { domain, known: false, reason: `The registry of .${answer.ending} does not share it.` };
    const { registeredAt } = answer.registration;
    if (!registeredAt) return { domain, known: false, reason: "The registry does not give a date." };
    return { domain, known: true, registeredAt, days: Math.max(0, ageInDays(registeredAt)) };
  } catch (error) {
    if (error instanceof ToolError) return { domain, known: false, reason: error.message };
    throw error;
  }
}

function checkAges(domains: DomainAge[]): Sign[] {
  return domains.flatMap((age): Sign[] => {
    if (!age.known) return [];
    if ("notRegistered" in age)
      return [{ id: `unregistered-${age.domain}`, strength: "strong", title: "Uses a domain that does not exist", detail: "Nobody has registered it, so it cannot be a real website or receive email. Check that you copied it correctly.", quotes: [age.domain] }];
    if (age.days >= YOUNG_DAYS) return [];
    const isNew = age.days < NEW_DOMAIN_DAYS;
    return [
      {
        id: `age-${age.domain}`,
        strength: isNew ? "strong" : "weak",
        title: `Uses a domain that is only ${ageText(age.days)} old`,
        detail: isNew ? "Fake offers often use new domains, because old ones get blocked. A company that has existed for years rarely has one." : "This fits a young company. It does not fit one that says it has existed for years.",
        quotes: [age.domain],
      },
    ];
  });
}

/** Only the names from `domainsToCheck` reach `lookUp`. The offer itself goes nowhere. */
export async function checkOffer(offer: Offer, lookUp: LookUp): Promise<OfferResult> {
  const addresses = findAddresses(offer);
  const domains = await Promise.all(domainsToCheck(addresses).map((domain) => findAge(domain, lookUp)));
  const signs = [...checkText(offer.text), ...checkAddresses(addresses), ...checkAges(domains)].sort((a, b) => ORDER.indexOf(a.strength) - ORDER.indexOf(b.strength));
  return { risk: rate(signs), signs, domains };
}
