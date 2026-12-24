import { z } from "zod";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { lookupRegistration } from "@/tools/whois/registration";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "domain-age",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    handler: ({ domain }) => lookupRegistration(domain),
  });
}
