"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { plural } from "@/lib/format";
import { CATEGORIES, toolHref, type ToolMeta } from "@/tools/registry";
import { searchTools } from "@/tools/search";

/** The whole catalog, narrowed down by words and category. */
export function ToolList() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const tools = searchTools(query, category);

  return (
    <>
      <div className="mb-3 grid gap-3 sm:grid-cols-[1fr_12rem]">
        <div>
          <label htmlFor="tool-filter" className="mb-1 block text-sm text-muted-foreground">
            Search tools
          </label>
          <Input
            id="tool-filter"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoCapitalize="none"
            autoComplete="off"
            className="h-10 text-base md:text-sm"
          />
        </div>
        <div>
          <label htmlFor="tool-category" className="mb-1 block text-sm text-muted-foreground">
            Category
          </label>
          <select
            id="tool-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="h-10 w-full rounded-lg border border-input bg-background px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
      </div>
      <p role="status" className="mb-3 text-sm text-muted-foreground">
        {tools.length > 0 ? plural(tools.length, "tool") : "No tool matches this search."}
      </p>

      {tools.length > 0 ? (
        <div className="divide-y border-y">
          {CATEGORIES.filter((name) => tools.some((tool) => tool.category === name)).map((name) => (
            <section key={name} className="py-3 sm:grid sm:grid-cols-[8rem_1fr]">
              <h3 className="mb-1 font-mono text-sm leading-6 text-muted-foreground">{name}</h3>
              <ul className="space-y-1.5">
                {tools.filter((tool) => tool.category === name).map((tool) => (
                  <ToolRow key={tool.slug} tool={tool} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <Button
          variant="outline"
          onClick={() => {
            setQuery("");
            setCategory("");
            document.getElementById("tool-filter")?.focus();
          }}
        >
          Show all tools
        </Button>
      )}
    </>
  );
}

function ToolRow({ tool }: { tool: ToolMeta }) {
  return (
    <li className="text-sm leading-6 sm:grid sm:grid-cols-[12rem_1fr_auto] sm:gap-x-4">
      {tool.available ? (
        <Link href={toolHref(tool.slug)} className="font-medium text-primary underline-offset-4 hover:underline">
          {tool.name}
        </Link>
      ) : (
        <span className="font-medium">{tool.name}</span>
      )}
      <p className="text-muted-foreground">{tool.summary}</p>
      {!tool.available && <span className="text-xs leading-6 text-muted-foreground">Not available yet</span>}
    </li>
  );
}
