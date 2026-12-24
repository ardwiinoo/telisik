import { z } from "zod";
import { requireApiKey } from "@/server/api-keys";
import { runTool } from "@/server/run-tool";
import { readScan } from "@/tools/url-scanner/urlscan";

const schema = z.object({ scanId: z.uuid("This is not a scan.") });

/** Progress of a scan. Counted apart from new scans, because one scan needs many of these. */
export function POST(request: Request) {
  return runTool(request, {
    slug: "url-scanner/result",
    schema,
    limit: { max: 60, windowSeconds: 60 },
    handler: ({ scanId }) => readScan(scanId, requireApiKey("url-scanner")),
  });
}
