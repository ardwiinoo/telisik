export type ReverseResult = {
  ip: string;
  checkedAt: string;
  /** `confirmed`: the name points back to the address. Null when that could not be checked. */
  names: { name: string; ttl: number; confirmed: boolean | null }[];
};
