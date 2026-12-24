import { z } from "zod";
import { ToolError } from "@/lib/tool-error";
import { INVALID_USERNAME, parseUsername } from "@/lib/username";
import { cached } from "@/server/cache";
import { parsedField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { streamLines } from "@/server/stream-lines";
import type { Site } from "@/tools/username-checker/check";
import { replay, searchSites, type Outcome } from "@/tools/username-checker/search";
import data from "@/tools/username-checker/sites.json";

const schema = z.object({ username: parsedField(parseUsername, INVALID_USERNAME) });
const sites = data.sites as Site[];

/** Each search opens hundreds of connections, so only a few may run together. */
const MAX_RUNNING = 2;
let running = 0;

const lifetime = ({ unknown }: Outcome) => (unknown.length > sites.length / 2 ? 60 : 3_600);

export function POST(request: Request) {
  return runTool(request, {
    slug: "username-checker",
    schema,
    limit: { max: 5, windowSeconds: 600 },
    handler: async ({ username }) => {
      if (running >= MAX_RUNNING)
        throw new ToolError(503, "busy", "Other people are searching right now. Try again in half a minute.");
      running++;
      return streamLines(async (send, left) => {
        try {
          send({ total: sites.length });
          let isLive = false;
          const outcome = await cached("username-checker", `${sites.length} ${username}`, lifetime, () => {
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
