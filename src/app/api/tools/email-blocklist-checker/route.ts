import { z } from "zod";
import { INVALID_IPV4 } from "@/lib/ip";
import { publicIpField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { checkBlocklists } from "@/tools/email-blocklist-checker/lists";

const schema = z.object({ ip: publicIpField.refine((ip) => !ip.includes(":"), INVALID_IPV4) });

export function POST(request: Request) {
  return runTool(request, {
    slug: "email-blocklist-checker",
    schema,
    limit: { max: 10, windowSeconds: 60 },
    handler: ({ ip }) => checkBlocklists(ip),
  });
}
