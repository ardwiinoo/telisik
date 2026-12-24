import { z } from "zod";
import { cached } from "@/server/cache";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { askRegistry, registeredPart } from "@/tools/whois/rdap";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "whois",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    handler: async ({ domain: asked }) => {
      const domain = registeredPart(asked);
      const answer = await cached("whois", domain, 3_600, () => askRegistry(domain));
      return asked === domain ? answer : { ...answer, asked };
    },
  });
}
