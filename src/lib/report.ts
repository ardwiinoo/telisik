import type { Conclusion } from "@/lib/verdict";

/** What most server tools answer: a conclusion, facts, lists and advice. Shown by `reportTool`. */
export type Report = {
  /** What was checked, such as a domain. */
  subject: string;
  checkedAt: string;
  /** The answer. It has a level when the tool judges a risk. */
  notice: Conclusion;
  rows?: { label: string; value: string }[];
  lists?: ReportList[];
  /** Things worth fixing or knowing. */
  remarks?: string[];
  /** Where to go on: a page of Telisik when it starts with a slash. */
  links?: { label: string; href: string }[];
};
export type ReportList = {
  title: string;
  /** One item, for screen readers. */
  what: string;
  items: { value: string; /** A few words beside the value. */ tag?: string; /** An explanation below it. */ note?: string }[];
  /** Said about the whole list, such as how many items were left out. */
  about?: string;
};

export const makeReport = (subject: string, report: Omit<Report, "subject" | "checkedAt">): Report => ({
  subject,
  checkedAt: new Date().toISOString(),
  ...report,
});
