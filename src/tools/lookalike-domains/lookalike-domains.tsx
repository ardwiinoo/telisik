"use client";

import { reportTool } from "@/components/report-tool";
import { CHECKED_ON } from "./brands";

export const LookalikeDomains = reportTool({
  slug: "lookalike-domains",
  field: "domain",
  risk: true,
  example: "klikbca-login.com",
  waiting: "Looking up about 200 names. This takes a few seconds.",
  about: `Covers usual typing mistakes, imitations, added words and other endings, not every possible name. Registered names without name servers are missed. Official addresses of well-known organisations were checked on ${CHECKED_ON}.`,
});
