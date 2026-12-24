export type Status = "found" | "missing" | "unknown";
export type Account = { name: string; category: string; url: string };

/** The answer comes line by line: first the number of sites, then a line for each site. */
export type Line = { total: number } | { status: "missing" } | ({ status: "found" | "unknown" } & Account);
