/** Reads robots.txt by the rules of RFC 9309. */
export type Rule = { allow: boolean; path: string };
export type Group = { agents: string[]; rules: Rule[] };
export type Robots = { groups: Group[]; sitemaps: string[]; unknown: string[] };

const KNOWN = new Set(["user-agent", "allow", "disallow", "sitemap"]);
/** Not in the standard, but common. They do not end a group. */
const EXTRA = new Set(["crawl-delay", "host", "clean-param", "content-signal", "content-usage", "noindex", "request-rate", "visit-time", "license"]);

export function parseRobots(text: string): Robots {
  const robots: Robots = { groups: [], sitemaps: [], unknown: [] };
  let group: Group | null = null;
  for (const raw of text.replace(/^\uFEFF/, "").split(/\r\n?|\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    if (!line) continue;
    const colon = line.indexOf(":");
    const name = line.slice(0, Math.max(colon, 0)).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (!KNOWN.has(name)) {
      if (!EXTRA.has(name)) robots.unknown.push(line);
      continue;
    }
    if (name === "sitemap") robots.sitemaps.push(value);
    else if (name === "user-agent") {
      // Several names in a row share the rules that follow.
      if (!group || group.rules.length > 0) robots.groups.push((group = { agents: [], rules: [] }));
      group.agents.push(value.toLowerCase());
    } else if (group) group.rules.push({ allow: name === "allow", path: value });
    else robots.unknown.push(line);
  }
  return robots;
}

/** Rules for one crawler: its own groups, or else those for everyone. */
export function rulesFor({ groups }: Robots, agent: string): { rules: Rule[]; named: boolean } {
  const own = groups.filter(({ agents }) => agents.includes(agent.toLowerCase()));
  const used = own.length > 0 ? own : groups.filter(({ agents }) => agents.includes("*"));
  return { rules: used.flatMap(({ rules }) => rules), named: own.length > 0 };
}

/** The rule that decides about a path: the longest that fits, and "allow" when two are equally long. */
export function decide(rules: Rule[], path: string): Rule | null {
  let best: Rule | null = null;
  for (const rule of rules) {
    if (!rule.path || !matches(rule.path, path)) continue;
    if (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow)) best = rule;
  }
  return best;
}

/**
 * `*` stands for anything, and `$` at the end for the end. Written by hand, because a regular
 * expression with many stars could be made to run for hours.
 */
export function matches(pattern: string, path: string): boolean {
  const isAnchored = pattern.endsWith("$");
  const [start, ...rest] = decode(isAnchored ? pattern.slice(0, -1) : pattern).split("*");
  const text = decode(path);
  if (!text.startsWith(start)) return false;
  if (rest.length === 0) return !isAnchored || text.length === start.length;
  const end = isAnchored ? rest.pop()! : "";
  let position = start.length;
  for (const part of rest) {
    const found = text.indexOf(part, position);
    if (found < 0) return false;
    position = found + part.length;
  }
  return text.length - end.length >= position && text.endsWith(end);
}

/** %7E and ~ are the same, but %2F is not a slash. */
const decode = (text: string) => text.replace(/%([0-9a-f]{2})/gi, (code, hex: string) => {
  const character = String.fromCharCode(parseInt(hex, 16));
  return /[\w.~-]/.test(character) ? character : code.toUpperCase();
});
