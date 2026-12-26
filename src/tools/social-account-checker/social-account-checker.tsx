"use client";

import { Tabs } from "@base-ui/react/tabs";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ExampleButton, ExternalLink, Footnote, Notice } from "@/components/result";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UsernameSearchResults, useUsernameSearch } from "@/components/username-search";
import { INVALID_USERNAME, parseUsername } from "@/lib/username";
import { ProfileLink } from "./profile-link";
import { TiktokProfile } from "./tiktok-profile";

const EXAMPLE = "nasa";
const SLUG = "social-account-checker";

export function SocialAccountChecker() {
  const [text, setText] = useState("");
  const [isInvalid, setIsInvalid] = useState(false);
  const [turn, setTurn] = useState(0);
  const { search, start, reset, cancel } = useUsernameSearch(SLUG);

  // The home page passes a username in the fragment. It is only filled in, and does not stay in the history.
  useEffect(() => {
    function readAddress() {
      const input = new URLSearchParams(location.hash.slice(1)).get("q");
      if (!input) return;
      setText(input);
      history.replaceState(null, "", location.pathname);
    }
    readAddress();
    window.addEventListener("hashchange", readAddress);
    return () => window.removeEventListener("hashchange", readAddress);
  }, []);

  const check = useCallback(
    (input: string) => {
      setText(input);
      const username = parseUsername(input);
      setIsInvalid(!username);
      if (!username) return reset();
      setTurn((current) => current + 1);
      void start(username);
    },
    [start, reset],
  );

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    check(text);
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
            With or without @. The platforms see Telisik, not you, until you open the TikTok tab or a profile. <ExampleButton onClick={() => check(EXAMPLE)}>Try an example</ExampleButton>
          </p>
        </div>
      </form>

      {search && (
        <div className="mt-8">
          <h2 className="mb-4 font-mono font-medium wrap-anywhere">@{search.username}</h2>
          <Notice tone="neutral" title="The same name does not mean the same person">
            Anyone can take a username that someone else uses on another platform. Judge each account by itself.
          </Notice>
          <ProfileTabs key={turn} username={search.username}>
            <UsernameSearchResults
              search={search}
              onCancel={cancel}
              onRetry={() => check(search.username)}
              filename="telisik-social"
              heading={<h3 className="font-semibold">Where this name is in use</h3>}
              warns={false}
            />
          </ProfileTabs>
        </div>
      )}
      <Footnote>
        Your username and the results are not stored. Facebook refuses automated checks, so it is not among the platforms. The list is based on{" "}
        <ExternalLink href="https://github.com/WebBreacher/WhatsMyName">WhatsMyName</ExternalLink> by Micah Hoffman and contributors,{" "}
        <ExternalLink href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</ExternalLink>.
      </Footnote>
    </>
  );
}

const TABS = { platforms: "Platforms", tiktok: "TikTok", instagram: "Instagram", facebook: "Facebook" };
const PANEL = "pt-6 outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

function ProfileTabs({ username, children }: { username: string; children: React.ReactNode }) {
  const [tab, setTab] = useState("platforms");
  // TikTok is contacted only when its tab is opened, and then stays, so that going back does not load it again.
  const [hasOpenedTiktok, setHasOpenedTiktok] = useState(false);

  return (
    <Tabs.Root
      value={tab}
      onValueChange={(value: string) => {
        setTab(value);
        if (value === "tiktok") setHasOpenedTiktok(true);
      }}
      className="mt-6"
    >
      <Tabs.List aria-label="Where to look" className="flex border-b">
        {Object.entries(TABS).map(([value, label]) => (
          <Tabs.Tab
            key={value}
            value={value}
            className="-mb-px min-h-11 border-b-2 border-transparent px-2.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-selected:border-primary aria-selected:text-foreground sm:px-4"
          >
            {label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      <Tabs.Panel value="platforms" className={PANEL}>
        {children}
      </Tabs.Panel>
      <Tabs.Panel value="tiktok" keepMounted className={PANEL}>
        {hasOpenedTiktok && <TiktokProfile username={username} />}
      </Tabs.Panel>
      <Tabs.Panel value="instagram" className={PANEL}>
        <ProfileLink platform="instagram" username={username} />
        <p className="mt-4 text-sm leading-6 text-muted-foreground">Telisik cannot show Instagram profiles here. The Platforms tab says whether the name is in use there. Instagram often asks you to log in. On the profile, open the menu and choose About this account to see when it joined and whether it had other names. A new account that claims years of business is a bad sign.</p>
      </Tabs.Panel>
      <Tabs.Panel value="facebook" className={PANEL}>
        <ProfileLink platform="facebook" username={username} />
        <p className="mt-4 text-sm leading-6 text-muted-foreground">Telisik has not checked whether this account exists, because Facebook refuses automated checks. It often asks you to log in. On a page, look at Page transparency to see when it was made and whether it had other names. A page without old posts and real comments is a bad sign.</p>
      </Tabs.Panel>
    </Tabs.Root>
  );
}
