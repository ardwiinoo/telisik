import { z } from "zod";
import { requireApiKey } from "@/server/api-keys";
import { cached } from "@/server/cache";
import { publicIpField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { checkReputation } from "@/tools/ip-reputation/abuseipdb";

const schema = z.object({ ip: publicIpField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "ip-reputation",
    schema,
    // The free plan allows 1,000 checks a day for everyone together.
    limit: { max: 30, windowSeconds: 3_600 },
    handler: ({ ip }) => {
      const key = requireApiKey("ip-reputation");
      return cached("ip-reputation", ip, 6 * 3_600, () => checkReputation(ip, key));
    },
  });
}
