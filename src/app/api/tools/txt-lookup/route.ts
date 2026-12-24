import { z } from "zod";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { explainTxt } from "@/tools/txt-lookup/explain";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "txt-lookup",
    schema,
    limit: { max: 30, windowSeconds: 60 },
    handler: ({ domain }) => explainTxt(domain),
  });
}
