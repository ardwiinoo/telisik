"use client";

import { reportTool } from "@/components/report-tool";

export const SitemapChecker = reportTool({
  slug: "sitemap-checker",
  field: "url",
  example: "https://www.cloudflare.com",
  hint: "A website, or the address of a sitemap.",
  about: "The pages themselves are not opened, so some may be gone.",
});
