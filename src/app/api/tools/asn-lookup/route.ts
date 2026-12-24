import { z } from "zod";
import { INVALID_NETWORK, parseNetwork } from "@/lib/asn";
import { parsedField } from "@/server/fields";
import { isPublicIp } from "@/server/public-ip";
import { runTool } from "@/server/run-tool";
import { lookUpNetwork } from "@/tools/asn-lookup/networks";

const schema = z.object({ network: parsedField(parseNetwork, INVALID_NETWORK).refine((value) => value.startsWith("AS") || isPublicIp(value), "This address exists only inside a local network or is reserved, so it belongs to no network on the internet.") });

export function POST(request: Request) {
  return runTool(request, {
    slug: "asn-lookup",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    handler: ({ network }) => lookUpNetwork(network),
  });
}
