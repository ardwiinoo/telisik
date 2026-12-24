import { z } from "zod";
import { ToolError } from "@/lib/tool-error";
import { INVALID_USERNAME, parseUsername } from "@/lib/username";
import { cached, readCache } from "@/server/cache";
import { parsedField } from "@/server/fields";
import { enforceLimit, runTool } from "@/server/run-tool";
import { streamLines } from "@/server/stream-lines";
import type { Site } from "@/tools/username-checker/check";
import { replay, searchSites, type Outcome } from "@/tools/username-checker/search";
import data from "@/tools/username-checker/sites.json";

const schema = z.object({ username: parsedField(parseUsername, INVALID_USERNAME) });
const sites = data.sites as Site[];

/** Each search opens hundreds of connections, so only a few may run together. */
const MAX_RUNNING = 2;
let running = 0;

const TOOL = "username-checker";
/** Only searches that ask the sites count here. The limit of the tool itself is for all requests. */
const SEARCHES = { slug: `${TOOL}:search`, limit: { max: 10, windowSeconds: 600 } };

const lifetime = ({ unknown }: Outcome) => (unknown.length > sites.length / 2 ? 60 : 3_600);

export function POST(request: Request) {
  return runTool(request, {
    slug: TOOL,
    schema,
    limit: { max: 60, windowSeconds: 600 },
    handler: async ({ username }) => {
      const key = `${sites.length} ${username}`;
      const kept = await readCache<Outcome>(TOOL, key);
      if (kept)
        return streamLines(async (send) => {
          send({ total: sites.length });
          replay(sites, username, kept, send);
        });

      if (running >= MAX_RUNNING)
        throw new ToolError(503, "busy", "Other people are searching right now. Try again in half a minute.");
      running++;
      try {
        await enforceLimit(request, SEARCHES);
      } catch (error) {
        running--;
        throw error;
      }
      return streamLines(async (send, left) => {
        try {
          send({ total: sites.length });
          let isLive = false;
          const outcome = await cached(TOOL, key, lifetime, () => {
            isLive = true;
            return searchSites(sites, username, send, left);
          });
          if (!isLive) replay(sites, username, outcome, send);
        } finally {
          running--;
        }
      });
    },
  });
}
