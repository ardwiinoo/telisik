import { z } from "zod";
import { requireApiKey } from "@/server/api-keys";
import { urlField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { startScan } from "@/tools/url-scanner/urlscan";

const schema = z.object({ url: urlField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "url-scanner",
    schema,
    limit: { max: 5, windowSeconds: 3_600 },
    maxBodyBytes: 8_192,
    handler: ({ url }) => startScan(url, requireApiKey("url-scanner")),
  });
}
