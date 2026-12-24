import { z } from "zod";
import { publicIpField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { lookupReverse } from "@/tools/reverse-dns/reverse";

const schema = z.object({ ip: publicIpField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "reverse-dns",
    schema,
    limit: { max: 30, windowSeconds: 60 },
    handler: ({ ip }) => lookupReverse(ip),
  });
}
