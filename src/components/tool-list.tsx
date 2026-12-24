"use client";

import Link from "next/link";
import { useState } from "react";
import { useServices } from "@/components/use-services";
import { FavouriteButton } from "@/components/favourite-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFavourites } from "@/lib/favourites";
import { plural } from "@/lib/format";
import { servicesOf } from "@/lib/services";
import { CATEGORIES, findTool, toolHref, type ToolMeta } from "@/tools/registry";
import { searchTools } from "@/tools/search";

/** The whole catalog, narrowed down by words and category. */
export function ToolList() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const tools = searchTools(query, category);
  // Names of tools that no longer exist are skipped.
  const favourites = useFavourites().flatMap((slug) => findTool(slug) ?? []);
  const services = useServices();
  const down = (services.status === "done" && services.answer.services?.filter(({ status }) => status === "down").map(({ id }) => id as string)) || [];
  const isNarrowed = query.trim() !== "" || category !== "";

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
          {!isNarrowed && favourites.length > 0 && <ToolGroup name="Favourites" tools={favourites} down={down} />}
          {CATEGORIES.filter((name) => tools.some((tool) => tool.category === name)).map((name) => (
            <ToolGroup key={name} name={name} tools={tools.filter((tool) => tool.category === name)} down={down} />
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

function ToolGroup({ name, tools, down }: { name: string; tools: ToolMeta[]; /** Ids of the services that are down. */ down: string[] }) {
  return (
    <section className="py-3 sm:grid sm:grid-cols-[8rem_1fr]">
      <h3 className="mb-1 font-mono text-sm leading-7 text-muted-foreground">{name}</h3>
      <ul className="space-y-0.5">
        {tools.map((tool) => (
          <ToolRow key={tool.slug} tool={tool} down={servicesOf(tool.slug).filter(({ id }) => down.includes(id)).map(({ name: service }) => service)} />
        ))}
      </ul>
    </section>
  );
}

function ToolRow({ tool, down }: { tool: ToolMeta; down: string[] }) {
  return (
    <li className="flex items-start gap-x-2 text-sm leading-7">
      <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[12rem_1fr_auto] sm:gap-x-4">
        {tool.available ? (
          <Link href={toolHref(tool.slug)} className="font-medium text-primary underline-offset-4 hover:underline">
            {tool.name}
          </Link>
        ) : (
          <span className="font-medium">{tool.name}</span>
        )}
        <p className="text-muted-foreground">
          {tool.summary}
          {down.length > 0 && <span className="ml-2 text-destructive">{down.join(" and ")} {down.length === 1 ? "is" : "are"} down.</span>}
        </p>
        {!tool.available && <span className="text-xs leading-6 text-muted-foreground">Not available yet</span>}
      </div>
      {tool.available && <FavouriteButton slug={tool.slug} name={tool.name} compact />}
    </li>
  );
}
