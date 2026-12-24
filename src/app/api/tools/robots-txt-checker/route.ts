import { z } from "zod";
import { urlField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { checkRobots } from "@/tools/robots-txt-checker/check";

const schema = z.object({ url: urlField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "robots-txt-checker",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    maxBodyBytes: 8_192,
    handler: ({ url }) => checkRobots(url),
  });
}
