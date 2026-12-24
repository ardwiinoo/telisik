import { z } from "zod";
import { urlField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { measureSite } from "@/tools/response-time/measure";

const schema = z.object({ url: urlField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "response-time",
    schema,
    limit: { max: 10, windowSeconds: 60 },
    maxBodyBytes: 8_192,
    handler: ({ url }) => measureSite(url),
  });
}
