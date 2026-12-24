"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { detectInput } from "@/lib/detect-input";
import { suggestTools, toolHref } from "@/tools/registry";

const KIND_LABEL = { domain: "a domain", ip: "an IP address", url: "a URL", username: "a username" };

/** A domain matches many tools. The rest is one press away. */
const SHOWN = 6;

export function SmartInput() {
  const [text, setText] = useState("");
  const [showAll, setShowAll] = useState(false);
  const router = useRouter();
  const detection = detectInput(text);
  const suggestions = detection ? suggestTools(detection) : [];
  const first = suggestions.find(({ tool }) => tool.available);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (first) router.push(toolHref(first.tool.slug, first.input));
  }

  return (
    <div>
      <form onSubmit={onSubmit} role="search">
        <label htmlFor="smart-input" className="mb-2 block text-sm text-muted-foreground">
          What do you want to check?
        </label>
        <div className="flex gap-2">
          <Input
            id="smart-input"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setShowAll(false);
            }}
            placeholder="example.com"
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby="smart-input-result"
            className="h-11 font-mono text-base md:text-base"
          />
          <Button type="submit" disabled={!first} className="h-11 px-4">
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
            {text.trim() && "Not recognised. "}
            Accepts a domain (example.com), an IP address (1.1.1.1), a URL (https://example.com/login)
            or a username (@budi_santoso).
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
      {!showAll && suggestions.length > SHOWN && (
        <Button variant="outline" className="mt-3" onClick={() => setShowAll(true)}>
          Show {suggestions.length - SHOWN} more
        </Button>
      )}
    </div>
  );
}
