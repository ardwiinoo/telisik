"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ExampleButton, ExternalLink, Footnote } from "@/components/result";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UsernameSearchResults, useUsernameSearch } from "@/components/username-search";
import { INVALID_USERNAME, parseUsername } from "@/lib/username";

const EXAMPLE = "octocat";

export function UsernameChecker() {
  const [text, setText] = useState("");
  const [isInvalid, setIsInvalid] = useState(false);
  const { search, start: ask, reset, cancel } = useUsernameSearch("username-checker");

  const start = useCallback(
    (input: string) => {
      setText(input);
      const username = parseUsername(input);
      setIsInvalid(!username);
      if (!username) return reset();
      // Keeps the address shareable. The fragment is never sent to the server.
      history.replaceState(null, "", `#q=${encodeURIComponent(username)}`);
      void ask(username);
    },
    [ask, reset],
  );

  useEffect(() => {
    function readAddress() {
      const input = new URLSearchParams(location.hash.slice(1)).get("q");
      if (input) start(input);
    }
    readAddress();
    window.addEventListener("hashchange", readAddress);
    return () => window.removeEventListener("hashchange", readAddress);
  }, [start]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    start(text);
  }

  return (
    <>
      {/* The field has no name, so a form sent before the page is ready cannot put it in the address. */}
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="tool-input" className="mb-2 block text-sm text-muted-foreground">
          Username
        </label>
        <div className="flex gap-2">
          <Input
            id="tool-input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={isInvalid}
            aria-describedby="tool-hint"
            className="h-11 font-mono text-base md:text-base"
          />
          <Button type="submit" className="h-11 px-4">
            Check
          </Button>
        </div>
        <div id="tool-hint" className="mt-2 text-sm text-muted-foreground">
          {isInvalid && (
            <span role="alert" className="block text-destructive">
              {INVALID_USERNAME}
            </span>
          )}
          <p>
            Telisik asks each site for the public page of this name. The sites see Telisik, not you.{" "}
            <ExampleButton onClick={() => start(EXAMPLE)}>Try an example</ExampleButton>
          </p>
        </div>
      </form>

      {search && (
        <div className="mt-8">
          <UsernameSearchResults
            search={search}
            onCancel={cancel}
            onRetry={() => start(search.username)}
            filename="telisik-username"
            heading={<h2 className="min-w-0 font-mono font-medium wrap-anywhere">{search.username}</h2>}
          />
        </div>
      )}
      <Footnote>
        Sites that refuse automated checks, such as Facebook, Reddit and Medium, are not in the list. Adult and dating sites are left out on purpose. The list is based on{" "}
        <ExternalLink href="https://github.com/WebBreacher/WhatsMyName">WhatsMyName</ExternalLink> by Micah Hoffman and contributors,{" "}
        <ExternalLink href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</ExternalLink>.
      </Footnote>
    </>
  );
}
