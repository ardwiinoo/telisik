import type { Risk, Sign } from "@/lib/signs";

export type Offer = { text: string; link: string; email: string; company: string; address: string };
export type DomainAge = { domain: string } & ({ known: true; registeredAt: string; days: number } | { known: true; notRegistered: true } | { known: false; reason: string });
export type OfferResult = { risk: Risk; signs: Sign[]; domains: DomainAge[] };
