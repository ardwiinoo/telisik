export type Rating = "good" | "weak" | "missing";
export type Check = { name: string; rating: Rating; value: string | null; advice: string };
export type CookieProblem = { name: string; missing: string[] };
export type HeadersResult = {
  asked: string;
  /** The page that was checked, after redirects. */
  url: string;
  status: number;
  checkedAt: string;
  checks: Check[];
  cookies: { total: number; problems: CookieProblem[] };
};
