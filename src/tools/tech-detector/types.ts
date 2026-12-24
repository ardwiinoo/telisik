export type Technology = { name: string; category: string; version: string | null; evidence: string };
export type TechResult = {
  asked: string;
  url: string;
  status: number;
  checkedAt: string;
  technologies: Technology[];
  /** The page was longer than what was read. */
  truncated: boolean;
};
