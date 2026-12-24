import { z } from "zod";
import { cached } from "@/server/cache";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { findLookalikeDomains } from "@/tools/lookalike-domains/check";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "lookalike-domains",
    schema,
    // One check asks DNS about 200 names.
    limit: { max: 10, windowSeconds: 600 },
    handler: ({ domain }) => cached("lookalike-domains", domain, 86_400, () => findLookalikeDomains(domain)),
  });
}
