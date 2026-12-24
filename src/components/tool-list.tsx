"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FavouriteButton } from "@/components/favourite-button";
import { useServices } from "@/components/use-services";
import { useFavourites } from "@/lib/favourites";
import { servicesOf } from "@/lib/services";
import { ICONS } from "@/tools/icons";
import { CATEGORIES, findTool, toolHref, TOOLS, type ToolMeta } from "@/tools/registry";

type Section = { id: string; name: string; tools: ToolMeta[] };

const SECTIONS: Section[] = CATEGORIES.map((name) => ({ id: name.toLowerCase(), name, tools: TOOLS.filter((tool) => tool.category === name) }));

/** The whole catalog, with the categories always at hand. */
export function ToolList() {
  // Names of tools that no longer exist are skipped.
  const favourites = useFavourites().flatMap((slug) => findTool(slug) ?? []);
  const sections = favourites.length > 0 ? [{ id: "favourites", name: "Favourites", tools: favourites }, ...SECTIONS] : SECTIONS;
  const services = useServices();
  const down = (services.status === "done" && services.answer.services?.filter(({ status }) => status === "down").map(({ id }) => id as string)) || [];

  return (
    <div className="sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-8">
      <CategoryNav sections={sections} />
      <div className="divide-y">
        {sections.map(({ id, name, tools }) => (
          <section key={id} id={id} aria-labelledby={`${id}-title`} className="scroll-mt-16 py-6 first:pt-4 sm:scroll-mt-4 sm:first:pt-0">
            <h3 id={`${id}-title`} className="mb-2 text-sm text-muted-foreground">
              {name} <span aria-hidden>·</span> {tools.length}
              <span className="sr-only"> {tools.length === 1 ? "tool" : "tools"}</span>
            </h3>
            <ul className="grid gap-x-6 sm:grid-cols-2 max-sm:divide-y">
              {tools.map((tool) => (
                <ToolRow key={tool.slug} tool={tool} down={servicesOf(tool.slug).filter((service) => down.includes(service.id)).map((service) => service.name)} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/** Beside the list on wide screens, and a row above it on phones. */
function CategoryNav({ sections }: { sections: Section[] }) {
  const [active, setActive] = useState(SECTIONS[0].id);
  const nav = useRef<HTMLElement>(null);
  /** Set by a press: the last sections are too short to reach the line, so the press decides until the user scrolls. */
  const pressed = useRef(false);
  const ids = sections.map(({ id }) => id).join(" ");

  useEffect(() => {
    let frame = 0;
    function update() {
      frame = 0;
      if (pressed.current) return;
      const line = window.innerHeight / 3;
      const passed = ids.split(" ").filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line);
      setActive(passed.at(-1) ?? ids.split(" ")[0]);
    }
    const onScroll = () => (frame ||= requestAnimationFrame(update));
    const onUserScroll = () => (pressed.current = false);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    for (const event of ["wheel", "touchmove", "keydown"]) window.addEventListener(event, onUserScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      for (const event of ["wheel", "touchmove", "keydown"]) window.removeEventListener(event, onUserScroll);
    };
  }, [ids]);

  useEffect(() => {
    // Keeps the marked category visible in the row, without moving the page.
    const list = nav.current?.querySelector("ul");
    const item = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (list && item) list.scrollTo({ left: item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2 });
  }, [active]);

  return (
    <nav ref={nav} aria-label="Categories" className="sticky top-0 z-20 -mx-4 border-b bg-background sm:top-4 sm:mx-0 sm:self-start sm:border-0">
      <ul className="relative flex gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:flex-col sm:gap-0.5 sm:overflow-visible sm:p-0">
        {sections.map(({ id, name }) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${id}`}
              aria-current={id === active ? "true" : undefined}
              onClick={() => {
                pressed.current = true;
                setActive(id);
              }}
              className="block rounded-lg border px-3 py-1.5 text-sm whitespace-nowrap text-muted-foreground hover:text-foreground aria-[current]:bg-muted aria-[current]:text-foreground sm:border-transparent"
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function ToolRow({ tool, down }: { tool: ToolMeta; down: string[] }) {
  const Icon = ICONS[tool.slug];
  return (
    <li className="group relative flex items-start gap-x-3 py-3 sm:py-2">
      {Icon && <Icon aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-primary" />}
      <div className="min-w-0 flex-1">
        {tool.available ? (
          // The link covers the whole row, except for the star.
          <Link href={toolHref(tool.slug)} prefetch={false} className="font-medium underline-offset-4 after:absolute after:inset-0 group-hover:underline">
            {tool.name}
          </Link>
        ) : (
          <span className="font-medium">{tool.name}</span>
        )}
        <p className="text-sm text-muted-foreground">
          {tool.summary}
          {down.length > 0 && (
            <span className="ml-2 text-destructive">
              {down.join(" and ")} {down.length === 1 ? "is" : "are"} down.
            </span>
          )}
        </p>
        {!tool.available && <span className="text-xs leading-6 text-muted-foreground">Not available yet</span>}
      </div>
      {tool.available && (
        <span className="relative z-10">
          <FavouriteButton slug={tool.slug} name={tool.name} compact />
        </span>
      )}
    </li>
  );
}
