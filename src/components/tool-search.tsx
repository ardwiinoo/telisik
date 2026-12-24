"use client";

import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { TOOLS, toolHref } from "@/tools/registry";

export function ToolSearch() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      setOpen((current) => !current);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  function choose(slug: string) {
    setOpen(false);
    router.push(toolHref(slug));
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)} aria-keyshortcuts="Control+K Meta+K">
        <SearchIcon aria-hidden />
        Find a tool
        <kbd className="ml-2 hidden font-mono text-xs text-muted-foreground sm:inline">Ctrl K</kbd>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} className="top-24 translate-y-0 p-0 sm:max-w-lg">
          <DialogTitle className="sr-only">Find a tool</DialogTitle>
          <DialogDescription className="sr-only">Type to filter, Enter to open.</DialogDescription>
          <Command>
            <CommandInput placeholder="Tool or category" aria-label="Find a tool" />
            <CommandList className="max-h-[min(24rem,60dvh)]">
              <CommandEmpty>No tool matches that. Try a category, such as domain.</CommandEmpty>
              <CommandGroup>
                {TOOLS.map((tool) => (
                  <CommandItem
                    key={tool.slug}
                    value={tool.name}
                    keywords={[tool.category, tool.summary, tool.alsoKnownAs ?? ""]}
                    disabled={!tool.available}
                    onSelect={() => choose(tool.slug)}
                    // Disabled items stay readable: the text says why, not the opacity.
                    className="data-[disabled=true]:text-muted-foreground data-[disabled=true]:opacity-100"
                  >
                    <span className="flex-1">{tool.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {tool.available ? tool.category : "Not available yet"}
                    </span>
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
