import { z } from "zod";
import { cached } from "@/server/cache";
import { publicIpField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { lookUpIp } from "@/tools/ip-info/internetdb";

const schema = z.object({ ip: publicIpField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "ip-info",
    schema,
    limit: { max: 30, windowSeconds: 60 },
    handler: ({ ip }) => cached("ip-info", ip, 86_400, () => lookUpIp(ip)),
  });
}
