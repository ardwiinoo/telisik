import { z } from "zod";
import { urlField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { previewLink } from "@/tools/link-preview/preview";

const schema = z.object({ url: urlField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "link-preview",
    schema,
    limit: { max: 10, windowSeconds: 60 },
    maxBodyBytes: 8_192,
    handler: ({ url }) => previewLink(url),
  });
}
