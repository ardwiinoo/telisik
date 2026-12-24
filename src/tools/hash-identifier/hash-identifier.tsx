"use client";

import { textTool } from "@/components/text-tool";
import { identifyHash } from "./identify";

export const HashIdentifier = textTool({
  label: "Hash",
  modes: [{ id: "identify", label: "Identify", example: "5f4dcc3b5aa765d61d8327deb882cf99" }],
  about: "This goes by the form of the hash alone. Several kinds look exactly the same, so where the hash came from decides.",
  run: identifyHash,
});
