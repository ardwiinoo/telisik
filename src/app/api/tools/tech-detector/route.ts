import { z } from "zod";
import { urlField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { detectTechnology } from "@/tools/tech-detector/detect";

const schema = z.object({ url: urlField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "tech-detector",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    maxBodyBytes: 8_192,
    handler: ({ url }) => detectTechnology(url),
  });
}
