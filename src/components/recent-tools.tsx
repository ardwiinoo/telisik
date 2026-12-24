"use client";

import Link from "next/link";
import { forgetTools, useRecentTools } from "@/lib/recent-tools";
import { findTool, toolHref } from "@/tools/registry";

export function RecentTools() {
  const tools = useRecentTools().flatMap((slug) => findTool(slug) ?? []);
  if (tools.length === 0) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <h2 id="recent-title">Recent</h2>
      <ul aria-labelledby="recent-title" className="flex flex-wrap gap-2">
        {tools.map(({ slug, name }) => (
          <li key={slug}>
            <Link href={toolHref(slug)} className="block rounded-lg bg-muted px-3 py-1.5 hover:text-foreground">
              {name}
            </Link>
          </li>
        ))}
      </ul>
      <button type="button" onClick={forgetTools} className="px-1 py-1.5 underline-offset-4 hover:text-foreground hover:underline">
        Clear<span className="sr-only"> recent tools</span>
      </button>
    </div>
  );
}
