import { z } from "zod";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { checkHsts } from "@/tools/hsts-checker/hsts";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "hsts-checker",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    handler: ({ domain }) => checkHsts(domain),
  });
}
