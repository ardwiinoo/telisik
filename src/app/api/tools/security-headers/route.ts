import { z } from "zod";
import { urlField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { inspectHeaders } from "@/tools/security-headers/inspect";

const schema = z.object({ url: urlField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "security-headers",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    maxBodyBytes: 8_192,
    // Not cached: owners check again right after a fix.
    handler: ({ url }) => inspectHeaders(url),
  });
}
