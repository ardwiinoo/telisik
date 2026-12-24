import { z } from "zod";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { checkSecurityTxt } from "@/tools/security-txt-checker/security-txt";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "security-txt-checker",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    handler: ({ domain }) => checkSecurityTxt(domain),
  });
}
