import { z } from "zod";
import { urlField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { checkSitemap } from "@/tools/sitemap-checker/sitemap";

const schema = z.object({ url: urlField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "sitemap-checker",
    schema,
    limit: { max: 10, windowSeconds: 60 },
    maxBodyBytes: 8_192,
    handler: ({ url }) => checkSitemap(url),
  });
}
