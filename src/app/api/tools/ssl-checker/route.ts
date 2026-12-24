import { z } from "zod";
import { domainField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { checkCertificate } from "@/tools/ssl-checker/certificate";

const schema = z.object({ domain: domainField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "ssl-checker",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    handler: ({ domain }) => checkCertificate(domain),
  });
}
