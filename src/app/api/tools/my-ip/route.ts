import { z } from "zod";
import { visitorIp } from "@/server/client-ip";
import { runTool } from "@/server/run-tool";
import { describeVisitor } from "@/tools/my-ip/describe";

export function POST(request: Request) {
  return runTool(request, {
    slug: "my-ip",
    schema: z.object({}),
    limit: { max: 30, windowSeconds: 60 },
    handler: async () => describeVisitor(visitorIp(request.headers)),
  });
}
