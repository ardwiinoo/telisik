import { plural } from "@/lib/format";
import { levelFrom, type Judgement } from "@/lib/verdict";
import type { HeadersResult } from "./types";

export function judgeHeaders({ checks, cookies, status }: Pick<HeadersResult, "checks" | "cookies" | "status">): Judgement {
  const open = checks.filter(({ rating }) => rating !== "good");
  // An error page often comes from another server than the site, so it proves nothing good.
  const isErrorPage = status >= 400;
  const level = levelFrom({ caution: open.length > 0 || cookies.problems.length > 0 || isErrorPage });
  const reasons = [
    ...(isErrorPage ? [`The site answered with an error (${status}). It may block automatic visits, so a browser could get different headers`] : []),
    ...open.map(({ name, rating }) => `${name}: ${rating}`),
    ...(cookies.problems.length > 0 ? [`${cookies.problems.length} of ${plural(cookies.total, "cookie")} ${cookies.problems.length === 1 ? "lacks" : "lack"} a protection`] : []),
  ];
  const title = `${checks.length - open.length} of ${checks.length} protections are good`;
  if (level === "caution") return { level, title, reasons, advice: "If it is your site, work through the list below. For a visitor, a missing protection does not mean that the site is dangerous." };
  return { level, title, reasons: ["Every protection that was checked is on"], advice: "Check again after changes to the site. This is no guarantee, because it says nothing about the rest of the site or its owner." };
}
