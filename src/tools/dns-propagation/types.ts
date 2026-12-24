export const TYPES = ["A", "AAAA", "CNAME", "MX", "NS", "TXT"] as const;
export type PropagationType = (typeof TYPES)[number];

export type ResolverAnswer = {
  resolver: string;
  /** Null when the service did not answer. */
  records: string[] | null;
  /** Seconds until the service asks again. */
  ttl: number | null;
  /** The same as what most services answer. */
  isCommon: boolean;
};
export type PropagationResult = {
  domain: string;
  type: PropagationType;
  checkedAt: string;
  status: "agree" | "differ" | "not_found";
  answers: ResolverAnswer[];
};
