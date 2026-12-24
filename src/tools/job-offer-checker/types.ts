export type Strength = "strong" | "medium" | "weak";
export type Risk = "low" | "medium" | "high";
export type Sign = {
  id: string;
  strength: Strength;
  title: string;
  /** Why it matters and what to do about it. */
  detail: string;
  /** The parts of the offer it is based on. */
  quotes: string[];
};
export type Offer = { text: string; link: string; email: string; company: string; address: string };
export type DomainAge = { domain: string } & ({ known: true; registeredAt: string; days: number } | { known: true; notRegistered: true } | { known: false; reason: string });
export type OfferResult = { risk: Risk; signs: Sign[]; domains: DomainAge[] };
