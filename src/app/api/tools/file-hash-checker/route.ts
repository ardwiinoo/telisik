import { z } from "zod";
import { requireApiKey } from "@/server/api-keys";
import { cached } from "@/server/cache";
import { parsedField } from "@/server/fields";
import { runTool } from "@/server/run-tool";
import { INVALID_HASH, parseHash } from "@/tools/file-hash-checker/types";
import { checkHash } from "@/tools/file-hash-checker/virustotal";

const schema = z.object({ hash: parsedField(parseHash, INVALID_HASH) });

export function POST(request: Request) {
  return runTool(request, {
    slug: "file-hash-checker",
    schema,
    // The free quota is 500 lookups a day and 4 a minute for everyone together.
    limit: { max: 10, windowSeconds: 3_600 },
    handler: ({ hash }) => {
      const key = requireApiKey("file-hash-checker");
      // An unknown file can become known soon after someone uploads it.
      return cached("file-hash-checker", hash, (result) => (result.status === "known" ? 86_400 : 3_600), () => checkHash(hash, key));
    },
  });
}
