"use client";

import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { plural } from "@/lib/format";
import { toolHref } from "@/tools/registry";
import { searchTools } from "@/tools/search";

const OPEN = "telisik:search";

export function ToolSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const found = searchTools(query);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      setQuery("");
      setOpen((current) => !current);
    }
    function onOpen() {
      setQuery("");
      setOpen(true);
    }
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN, onOpen);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN, onOpen);
    };
  }, []);

  return (
    <>
      <Button
        variant="outline"
        onClick={() => {
          setQuery("");
          setOpen(true);
        }}
        aria-keyshortcuts="Control+K Meta+K"
        // The home page has its own field for this on phones.
        className="max-sm:[body:has(#home-search)_&]:hidden"
      >
        <SearchIcon aria-hidden />
        Find a tool
        <kbd className="ml-2 hidden font-mono text-xs text-muted-foreground sm:inline">Ctrl K</kbd>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} className="top-24 translate-y-0 p-0 sm:max-w-lg">
          <DialogTitle className="sr-only">Find a tool</DialogTitle>
          <DialogDescription className="sr-only">Type to filter, Enter to open.</DialogDescription>
          <Command shouldFilter={false}>
            <CommandInput placeholder="Name, purpose or category" aria-label="Find a tool" value={query} onValueChange={setQuery} />
            <p role="status" className="px-3 pt-2 text-xs text-muted-foreground">
              {found.length > 0 ? plural(found.length, "tool") : "No tool matches that. Try one word, such as domain or photo."}
            </p>
            <CommandList className="max-h-[min(24rem,60dvh)]">
              <CommandGroup>
                {found.map((tool) => (
                  <CommandItem
                    key={tool.slug}
                    value={tool.slug}
                    disabled={!tool.available}
                    onSelect={() => {
                      setOpen(false);
                      router.push(toolHref(tool.slug));
                    }}
                    // Disabled items stay readable: the text says why, not the opacity.
                    className="data-[disabled=true]:text-muted-foreground data-[disabled=true]:opacity-100"
                  >
                    <span className="flex-1">{tool.name}</span>
                    <span className="text-xs text-muted-foreground">{tool.available ? tool.category : "Not available yet"}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Looks like a field, because that is what people look for on a phone. */
export function HomeSearch() {
  return (
    <button id="home-search" type="button" onClick={() => window.dispatchEvent(new Event(OPEN))} className="mt-3 flex h-11 w-full items-center gap-2 rounded-lg border px-3 text-muted-foreground sm:hidden">
      <SearchIcon aria-hidden className="size-4" />
      Find a tool
    </button>
  );
}
