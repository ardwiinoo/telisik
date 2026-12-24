import { z } from "zod";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { checkEmailAuth } from "@/tools/email-auth-checker/check";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "email-auth-checker",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    // Not cached: owners check again right after a fix.
    handler: ({ domain }) => checkEmailAuth(domain),
  });
}
