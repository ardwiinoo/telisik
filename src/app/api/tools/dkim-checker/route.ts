import { z } from "zod";
import { domainField, parsedField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { checkDkim, INVALID_SELECTOR, parseSelector } from "@/tools/dkim-checker/dkim";

const schema = z.object({ domain: domainField, selector: parsedField(parseSelector, INVALID_SELECTOR) });

export function POST(request: Request) {
  return runTool(request, {
    slug: "dkim-checker",
    schema,
    limit: { max: 20, windowSeconds: 60 },
    handler: ({ domain, selector }) => checkDkim(domain, selector),
  });
}
