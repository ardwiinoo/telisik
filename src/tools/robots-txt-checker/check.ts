import { plural } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";
import { safeFetch } from "@/server/safe-fetch";
import { decide, parseRobots, rulesFor } from "./robots";

/** Google reads no more than this. */
const MAX_BYTES = 512_000;
const MAX_RULES = 200;

const CRAWLERS: [agent: string, what: string][] = [
  ["Googlebot", "Google Search"],
  ["Bingbot", "Bing, also used by other search engines"],
  ["DuckDuckBot", "DuckDuckGo"],
  ["GPTBot", "Trains the models of OpenAI"],
  ["OAI-SearchBot", "Search in ChatGPT"],
  ["ClaudeBot", "Trains the models of Anthropic"],
  ["Google-Extended", "Use by Gemini. Does not affect Google Search"],
  ["Applebot-Extended", "Use for the models of Apple"],
  ["PerplexityBot", "Search in Perplexity"],
  ["Meta-ExternalAgent", "Trains the models of Meta"],
  ["Amazonbot", "Alexa and other services of Amazon"],
  ["Bytespider", "ByteDance, the maker of TikTok"],
  ["CCBot", "Common Crawl, a public archive that many models are trained on"],
];

export async function checkRobots(asked: string, fetcher: typeof safeFetch = safeFetch): Promise<Report> {
  const { origin, pathname, search, host } = new URL(asked);
  const path = pathname + search;
  const { status, body, truncated, headers } = await fetcher(`${origin}/robots.txt`, { maxBytes: MAX_BYTES });
  const text = body.toString("utf8");

  if (status >= 500)
    return makeReport(asked, { notice: { tone: "danger", title: "robots.txt could not be read", text: `The server answers with an error (${status}). Search engines then stop visiting the site until it works again.` } });
  if (status >= 400)
    return makeReport(asked, {
      notice: { tone: "neutral", title: "No robots.txt", text: `The server answers with ${status}, so every crawler may open everything. That is fine for most sites.` },
    });
  if (/^\s*<(!doctype|html|head|\?xml)/i.test(text))
    return makeReport(asked, { notice: { tone: "neutral", title: "No robots.txt", text: "The server shows a web page at that address instead. Crawlers find no rules in it, so they may open everything. It is better to answer with 404." } });

  const robots = parseRobots(text);
  const crawlers = CRAWLERS.map(([agent, what]) => {
    const { rules, named } = rulesFor(robots, agent);
    const rule = decide(rules, path);
    return { agent, what, named, rule, allowed: rule?.allow ?? true };
  });
  const blocked = crawlers.filter(({ allowed }) => !allowed);
  const google = crawlers[0];

  const remarks: string[] = [];
  if (robots.unknown.length > 0) remarks.push(`Crawlers ignore ${plural(robots.unknown.length, "line")} they do not understand, such as "${robots.unknown[0].slice(0, 80)}".`);
  if (robots.sitemaps.length === 0) remarks.push("No sitemap is named. A line such as Sitemap: https://example.com/sitemap.xml helps search engines find every page.");
  if (truncated) remarks.push("The file is larger than 500 kB. Crawlers ignore the rest.");
  if (!String(headers["content-type"] ?? "").toLowerCase().includes("text/plain")) remarks.push("The file should be sent as text/plain.");

  const rules = robots.groups.flatMap(({ agents, rules }) => rules.map(({ allow, path }) => ({ value: `${allow ? "Allow" : "Disallow"}: ${path}`, tag: agents.join(", ") })));
  return makeReport(asked, {
    notice: {
      tone: google.allowed ? "accent" : "danger",
      title: !google.allowed ? `Google may not open ${path}` : blocked.length === 0 ? `Every crawler may open ${path}` : `Search engines may open ${path}, ${plural(blocked.length, "crawler")} may not`,
      text: google.allowed ? undefined : "The page can still appear in results, but without a description. To keep it out, allow it here and send noindex instead.",
    },
    remarks,
    lists: [
      {
        title: `Who may open ${path}`, what: "crawler",
        items: crawlers.map(({ agent, what, allowed, rule, named }) => ({
          value: agent, tag: allowed ? "allowed" : "blocked",
          note: `${what}.${rule ? ` Decided by ${rule.allow ? "Allow" : "Disallow"}: ${rule.path}${named ? "" : " for everyone"}.` : ""}`,
        })),
      },
      { title: "Sitemaps", what: "sitemap", items: robots.sitemaps.slice(0, 50).map((value) => ({ value })) },
      { title: "Rules", what: "rule", items: rules.slice(0, MAX_RULES), about: rules.length > MAX_RULES ? `The first ${MAX_RULES} of ${rules.length.toLocaleString("en-US")} are shown.` : undefined },
    ],
    links: [{ label: `Check the sitemap of ${host}`, href: `/tools/sitemap-checker#q=${encodeURIComponent(origin)}` }],
  });
}
