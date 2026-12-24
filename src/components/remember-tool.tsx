"use client";

import { useEffect } from "react";
import { rememberTool } from "@/lib/recent-tools";

/** Puts a tool under "Recent" on the home page. */
export function RememberTool({ slug }: { slug: string }) {
  useEffect(() => rememberTool(slug), [slug]);
  return null;
}
