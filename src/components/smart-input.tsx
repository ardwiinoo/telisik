"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { detectInput } from "@/lib/detect-input";
import { suggestTools, toolHref, type ToolMeta } from "@/tools/registry";
import { searchTools } from "@/tools/search";

const KIND_LABEL = { domain: "a domain", ip: "an IP address", url: "a URL", username: "a username" };

/** A domain matches many tools. The rest is one press away. */
const SHOWN = 6;
/** Shorter texts match half of the catalog. */
const MIN_NAME = 2;
const MAX_NAMED = 4;

/** Many people type what they want to do. A bare word can also be a username, so both are offered. */
function toolsNamed(text: string, kind?: string): ToolMeta[] {
  if (text.trim().length < MIN_NAME || (kind && kind !== "username")) return [];
  return searchTools(text).filter(({ available }) => available).slice(0, MAX_NAMED);
}

export function SmartInput() {
  const [text, setText] = useState("");
  const [showAll, setShowAll] = useState(false);
  const router = useRouter();
  const detection = detectInput(text);
  const suggestions = detection ? suggestTools(detection) : [];
  const named = toolsNamed(text, detection?.kind);
  const first = suggestions.find(({ tool }) => tool.available) ?? (named[0] && { tool: named[0], input: undefined });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (first) router.push(toolHref(first.tool.slug, first.input));
  }

  return (
    <div>
      <form onSubmit={onSubmit} role="search">
        <label htmlFor="smart-input" className="sr-only">
          What do you want to check?
        </label>
        <div className="flex items-center gap-2 rounded-xl border border-input bg-popover p-2 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
          <Input
            id="smart-input"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setShowAll(false);
            }}
            placeholder="Link, domain, IP or username"
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby="smart-input-result"
            className="h-10 min-w-0 flex-1 border-0 bg-transparent font-mono placeholder:font-sans max-sm:placeholder:text-sm text-base shadow-none focus-visible:ring-0 md:text-base dark:bg-transparent"
          />
          <Button type="submit" disabled={!first} className="h-10 px-4">
            Check
          </Button>
        </div>
      </form>

      <div id="smart-input-result" aria-live="polite" className="mt-3 min-h-6 text-sm">
        {detection ? (
          <p>
            Looks like <span className="text-primary">{KIND_LABEL[detection.kind]}</span>.
            {!first && " The tools for it are not available yet."}
          </p>
        ) : (
          <p className="text-muted-foreground">
            {named.length > 0
              ? "Tools that match:"
              : `${text.trim() ? "Not recognised. " : ""}For example example.com, 1.1.1.1, https://example.com/login or @budi_santoso.`}
          </p>
        )}
      </div>

      {suggestions.length > 0 && (
        <ul aria-label="Suggested tools" className="mt-2 divide-y border-y">
          {suggestions.slice(0, showAll ? undefined : SHOWN).map(({ tool, input }) => (
            <li key={tool.slug}>
              {tool.available ? (
                <Link
                  href={toolHref(tool.slug, input)}
                  className="flex flex-wrap items-baseline gap-x-3 px-2 py-2.5 hover:bg-muted"
                >
                  <span className="font-medium text-primary">{tool.name}</span>
                  <span className="font-mono text-sm break-all">{input}</span>
                </Link>
              ) : (
                <div className="flex flex-wrap justify-between gap-x-3 px-2 py-2.5 text-sm text-muted-foreground">
                  <span>{tool.name}</span>
                  <span>Not available yet</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {named.length > 0 && (
        <ul aria-label="Tools with this name" className="mt-2 divide-y border-y">
          {named.map(({ slug, name, summary }) => (
            <li key={slug}>
              <Link href={toolHref(slug)} className="flex flex-wrap items-baseline gap-x-3 px-2 py-2.5 hover:bg-muted">
                <span className="font-medium text-primary">{name}</span>
                <span className="text-sm text-muted-foreground">{summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {!showAll && suggestions.length > SHOWN && (
        <Button variant="outline" className="mt-3" onClick={() => setShowAll(true)}>
          Show {suggestions.length - SHOWN} more
        </Button>
      )}
    </div>
  );
}
