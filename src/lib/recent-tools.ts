import { storedList } from "./stored-list";

// Names of tools only. What was looked up is never kept.
const recent = storedList("telisik-recent");
const KEPT = 5;

/** Slugs of the tools opened last, the newest first. */
export const useRecentTools = recent.useList;
export const withNewest = (list: string[], slug: string) => [slug, ...list.filter((other) => other !== slug)].slice(0, KEPT);
export const rememberTool = (slug: string) => recent.change((list) => withNewest(list, slug));
export const forgetTools = () => recent.change(() => []);
