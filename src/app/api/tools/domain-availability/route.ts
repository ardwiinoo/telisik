import { z } from "zod";
import { parsedField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { checkAvailability } from "@/tools/domain-availability/availability";
import { INVALID_NAME, parseName } from "@/tools/domain-availability/types";
import { registrationOf } from "@/tools/whois/registration";

const schema = z.object({ name: parsedField(parseName, INVALID_NAME) });

export function POST(request: Request) {
  return runTool(request, {
    slug: "domain-availability",
    schema,
    // One check can ask ten registries.
    limit: { max: 10, windowSeconds: 60 },
    handler: ({ name }) => checkAvailability(name, registrationOf),
  });
}
