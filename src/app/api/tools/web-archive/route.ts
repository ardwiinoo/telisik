import { z } from "zod";
import { cached } from "@/server/cache";
import { urlField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { findCopies, lifetime } from "@/tools/web-archive/wayback";

const schema = z.object({ url: urlField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "web-archive",
    schema,
    limit: { max: 10, windowSeconds: 60 },
    maxBodyBytes: 8_192,
    handler: ({ url }) => cached("web-archive", url, lifetime, () => findCopies(url)),
  });
}
