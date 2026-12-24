import { z } from "zod";
import { urlField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { expand } from "@/tools/short-link-expander/expand";

const schema = z.object({ url: urlField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "short-link-expander",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    maxBodyBytes: 8_192,
    handler: ({ url }) => expand(url),
  });
}
