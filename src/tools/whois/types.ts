export type Registration = {
  registrar: string | null;
  registeredAt: string | null;
  expiresAt: string | null;
  changedAt: string | null;
  states: string[];
  nameservers: string[];
  /** Null when the registry does not say. */
  dnssec: boolean | null;
};
export type RegistryAnswer = { domain: string; checkedAt: string } & (
  | { status: "found"; registration: Registration }
  | { status: "not_registered" }
  | { status: "no_rdap"; ending: string }
);
/** `asked` is what the user entered, when only a part of it is a registered domain. */
export type WhoisResult = RegistryAnswer & { asked?: string };

const DAY_MS = 86_400_000;
export const NEW_DOMAIN_DAYS = 90;

export const ageInDays = (registeredAt: string, now = Date.now()) => Math.floor((now - Date.parse(registeredAt)) / DAY_MS);

export function ageText(days: number): string {
  const [count, unit] = days >= 730 ? [Math.floor(days / 365.25), "years"] : days >= 60 ? [Math.floor(days / 30.44), "months"] : [days, days === 1 ? "day" : "days"];
  return `${count} ${unit}`;
}
