import { z } from "zod";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { explainNs } from "@/tools/ns-lookup/explain";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "ns-lookup",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    handler: ({ domain }) => explainNs(domain),
  });
}
