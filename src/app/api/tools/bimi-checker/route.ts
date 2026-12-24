import { z } from "zod";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { checkBimi } from "@/tools/bimi-checker/bimi";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "bimi-checker",
    schema,
    limit: { max: 10, windowSeconds: 60 },
    handler: ({ domain }) => checkBimi(domain),
  });
}
