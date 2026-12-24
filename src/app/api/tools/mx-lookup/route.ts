import { z } from "zod";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { explainMx } from "@/tools/mx-lookup/explain";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "mx-lookup",
    schema,
    limit: { max: 30, windowSeconds: 60 },
    handler: ({ domain }) => explainMx(domain),
  });
}
