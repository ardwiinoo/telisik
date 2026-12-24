import { cached } from "@/server/cache";
import { askRegistry, registeredPart } from "./rdap";
import type { RegistryAnswer, WhoisResult } from "./types";

/** Asks the registry about a registered domain, or uses its answer of the last hour. */
export const registrationOf = (domain: string): Promise<RegistryAnswer> => cached("whois", domain, 3_600, () => askRegistry(domain));

/** The same for any name, by the part of it that someone registered. */
export async function lookupRegistration(asked: string): Promise<WhoisResult> {
  const domain = registeredPart(asked);
  const answer = await registrationOf(domain);
  return asked === domain ? answer : { ...answer, asked };
}
