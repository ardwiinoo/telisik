import { z } from "zod";
import { cached } from "@/server/cache";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { findSubdomains } from "@/tools/subdomain-finder/crtsh";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "subdomain-finder",
    schema,
    limit: { max: 10, windowSeconds: 60 },
    handler: ({ domain }) => cached("subdomain-finder", domain, 86_400, () => findSubdomains(domain)),
  });
}
