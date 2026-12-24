import { z } from "zod";
import { parseDomain } from "@/lib/domain";
import { runTool } from "@/server/run-tool";
import { lookupDns } from "@/tools/dns-lookup/doh";
import { INVALID_DOMAIN } from "@/tools/dns-lookup/types";

const schema = z.object({
  domain: z.string(INVALID_DOMAIN).transform((input, ctx) => {
    const domain = parseDomain(input);
    if (domain) return domain;
    ctx.addIssue({ code: "custom", message: INVALID_DOMAIN });
    return z.NEVER;
  }),
});

export function POST(request: Request) {
  return runTool(request, {
    slug: "dns-lookup",
    schema,
    limit: { max: 30, windowSeconds: 60 },
    handler: ({ domain }) => lookupDns(domain),
  });
}
