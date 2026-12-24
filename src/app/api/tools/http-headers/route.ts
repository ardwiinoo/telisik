import { z } from "zod";
import { urlField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { listHeaders } from "@/tools/http-headers/headers";

const schema = z.object({ url: urlField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "http-headers",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    maxBodyBytes: 8_192,
    handler: ({ url }) => listHeaders(url),
  });
}
