import { z } from "zod";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { lookupDns } from "@/tools/dns-lookup/doh";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "dns-lookup",
    schema,
    limit: { max: 30, windowSeconds: 60 },
    handler: ({ domain }) => lookupDns(domain),
  });
}
