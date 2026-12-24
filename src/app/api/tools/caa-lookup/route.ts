import { z } from "zod";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { explainCaa } from "@/tools/caa-lookup/explain";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "caa-lookup",
    schema,
    limit: { max: 30, windowSeconds: 60 },
    handler: ({ domain }) => explainCaa(domain),
  });
}
