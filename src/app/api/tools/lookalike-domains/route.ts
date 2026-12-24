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
    // The number goes up when the shape of a report changes, so that no old one is shown.
    handler: ({ domain }) => cached("lookalike-domains:2", domain, 86_400, () => findLookalikeDomains(domain)),
  });
}
