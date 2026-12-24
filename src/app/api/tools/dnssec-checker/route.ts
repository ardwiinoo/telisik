import { z } from "zod";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { checkDnssec } from "@/tools/dnssec-checker/dnssec";
import { registeredPart } from "@/tools/whois/rdap";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "dnssec-checker",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    handler: async ({ domain: asked }) => {
      const domain = registeredPart(asked);
      return { ...(await checkDnssec(domain)), ...(asked !== domain && { asked }) };
    },
  });
}
