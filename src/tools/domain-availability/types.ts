import { parseDomain } from "@/lib/domain";

/** Checked for a name without an ending. All have a registry with a public lookup. */
export const ENDINGS = ["com", "id", "co.id", "my.id", "web.id", "net", "org", "xyz", "app", "dev"];

export type NameStatus = { domain: string; status: "taken" | "free" | "unknown"; /** Why it is unknown. */ reason?: string };
export type AvailabilityResult = { asked: string; checkedAt: string; names: NameStatus[] };

/** A domain, or a name without an ending. */
export function parseName(input: string): string | null {
  const text = input.trim();
  if (text.includes(".")) return parseDomain(text);
  // Checked as part of a domain, so international names get the same rules.
  const domain = /[/:?#@]/.test(text) ? null : parseDomain(`${text}.com`);
  return domain && !domain.includes("_") ? domain.slice(0, -4) : null;
}
export const INVALID_NAME = "Enter a name such as tokobudi, or a domain such as tokobudi.com. Use letters, digits and hyphens, without spaces.";
