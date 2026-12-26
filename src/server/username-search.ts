import { z } from "zod";
import { ToolError } from "@/lib/tool-error";
import { INVALID_USERNAME, parseUsername } from "@/lib/username";
import { cached, readCache } from "@/server/cache";
import { parsedField } from "@/server/fields";
import { enforceLimit, runTool } from "@/server/run-tool";
import { streamLines } from "@/server/stream-lines";
import type { Site } from "@/tools/username-checker/check";
import { replay, searchSites, type Outcome } from "@/tools/username-checker/search";

export const usernameSchema = z.object({ username: parsedField(parseUsername, INVALID_USERNAME) });

/** Each search opens many connections, so only a few may run together, whichever tool started them. */
const MAX_RUNNING = 2;
let running = 0;

type Options = {
  slug: string;
  sites: readonly Site[];
  /** Keeps the outcome for a while, without the username. Off for tools that promise to keep nothing. */
  keep: boolean;
};

/** Answers a request with one line for each site, as soon as the site has answered. */
export function searchUsername(request: Request, { slug, sites, keep }: Options, search = searchSites) {
  const lifetime = ({ unknown }: Outcome) => (unknown.length > sites.length / 2 ? 60 : 3_600);

  return runTool(request, {
    slug,
    schema: usernameSchema,
    limit: { max: 60, windowSeconds: 600 },
    handler: async ({ username }) => {
      const key = `${sites.length} ${username}`;
      const kept = keep ? await readCache<Outcome>(slug, key) : undefined;
      if (kept)
        return streamLines(async (send) => {
          send({ total: sites.length });
          replay(sites, username, kept, send);
        });

      if (running >= MAX_RUNNING)
        throw new ToolError(503, "busy", "Other people are searching right now. Try again in half a minute.");
      running++;
      try {
        // Only searches that ask the sites count here. The limit of the tool itself is for all requests.
        await enforceLimit(request, { slug: `${slug}:search`, limit: { max: 10, windowSeconds: 600 } });
      } catch (error) {
        running--;
        throw error;
      }
      return streamLines(async (send, left) => {
        try {
          send({ total: sites.length });
          if (!keep) return void (await search(sites, username, send, left));
          let isLive = false;
          const outcome = await cached(slug, key, lifetime, () => {
            isLive = true;
            return search(sites, username, send, left);
          });
          if (!isLive) replay(sites, username, outcome, send);
        } finally {
          running--;
        }
      });
    },
  });
}
