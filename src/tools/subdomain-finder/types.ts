export type Subdomain = { name: string; newestCertificate: string };
export type SubdomainResult = {
  domain: string;
  checkedAt: string;
  /** How many were found. `names` holds at most MAX_NAMES of them. */
  total: number;
  names: Subdomain[];
};
export const MAX_NAMES = 5_000;
