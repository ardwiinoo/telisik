import { z } from "zod";
import { parsedField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { INVALID_MAC, parseMac } from "@/tools/mac-vendor/mac";
import { describeMac } from "@/tools/mac-vendor/makers";

const schema = z.object({ mac: parsedField(parseMac, INVALID_MAC) });

export function POST(request: Request) {
  return runTool(request, {
    slug: "mac-vendor",
    schema,
    limit: { max: 30, windowSeconds: 60 },
    handler: async ({ mac }) => describeMac(mac),
  });
}
