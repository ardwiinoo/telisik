export type DnssecKey = { tag: number; algorithm: string; role: "signs the keys" | "signs the records"; isOutdated: boolean };
export type DnssecLink = { tag: number; algorithm: string; digest: string; hasKey: boolean; isOutdated: boolean };
export type DnssecResult = {
  domain: string;
  /** What the user entered, when only a part of it is a registered domain. */
  asked?: string;
  checkedAt: string;
} & ({ status: "not_found" } | {
  /** "unlinked": signed, but the registry does not know. "unclear": signed, but the resolver did not vouch for it. */
  status: "valid" | "unsigned" | "unlinked" | "broken" | "unclear";
  keys: DnssecKey[];
  links: DnssecLink[];
});
