import { z } from "zod";
import { urlField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { checkCompression } from "@/tools/compression-checker/compress";

const schema = z.object({ url: urlField });

export function POST(request: Request) {
  return runTool(request, {
    slug: "compression-checker",
    schema,
    limit: { max: 10, windowSeconds: 60 },
    maxBodyBytes: 8_192,
    handler: ({ url }) => checkCompression(url),
  });
}
