import { z } from "zod";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { comparePropagation } from "@/tools/dns-propagation/compare";
import { TYPES } from "@/tools/dns-propagation/types";

const schema = z.object({ domain: domainField, type: z.enum(TYPES, "Choose a type of record from the list.") });

export function POST(request: Request) {
  return runTool(request, {
    slug: "dns-propagation",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    handler: ({ domain, type }) => comparePropagation(domain, type),
  });
}
