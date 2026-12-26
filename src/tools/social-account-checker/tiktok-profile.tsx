"use client";

import { useEffect, useRef, useState } from "react";
import { Notice } from "@/components/result";
import { useToolRun } from "@/components/server-tool";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { callTool } from "@/lib/call-tool";
import { PROFILES, readHeight, TIKTOK_ORIGIN, tiktokFrame } from "./profiles";
import { ProfileLink } from "./profile-link";

/** A frame that is blocked gives no error, so silence has to count as one. */
const TIMEOUT_MS = 20_000;

/** Asks TikTok as soon as it is on the page, so it must only be there after the user asked for it. */
export function TiktokProfile({ username }: { username: string }) {
  const { state, start } = useToolRun<{ canEmbed: boolean }>((value, signal) => callTool("social-account-checker/tiktok", { username: value }, signal));
  useEffect(() => void start(username), [start, username]);

  return (
    <>
      {(state.status === "idle" || state.status === "loading") && <Waiting />}
      {state.status === "failed" && (
        <CannotShow reason={state.message}>
          <Button variant="outline" className="mt-3" onClick={() => void start(username)}>
            Try again
          </Button>
        </CannotShow>
      )}
      {state.status === "done" && (state.result.canEmbed ? <Frame username={username} /> : <CannotShow reason="TikTok does not let other sites show it. That also happens to private accounts and to those of people under age." />)}
      <div className="mt-6">
        <ProfileLink platform="tiktok" username={username} />
      </div>
    </>
  );
}

const Waiting = () => (
  <div>
    <p role="status" className="mb-3 text-sm text-muted-foreground">
      Asking TikTok for the profile.
    </p>
    <Skeleton className="h-40 w-full" />
  </div>
);

const CannotShow = ({ reason, children }: { reason: string; children?: React.ReactNode }) => (
  <Notice tone="neutral" role="status" title="Cannot be shown">
    <p>{reason} This does not mean that the account does not exist. Open the profile to see for yourself.</p>
    {children}
  </Notice>
);

function Frame({ username }: { username: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  const [isLate, setIsLate] = useState(false);

  useEffect(() => {
    function onMessage({ origin, source, data }: MessageEvent) {
      if (origin !== TIKTOK_ORIGIN || source !== frame.current?.contentWindow) return;
      const reported = readHeight(data);
      if (reported) setHeight(reported);
    }
    window.addEventListener("message", onMessage);
    const timer = setTimeout(() => setIsLate(true), TIMEOUT_MS);
    return () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className="relative">
      {!height && (isLate ? <CannotShow reason={`${PROFILES.tiktok.name} did not answer in time, or something in your browser blocks it.`} /> : <Waiting />)}
      {/* It may not lead this page elsewhere. Hidden until it shows something, but with its full width, which decides its height. */}
      <iframe
        ref={frame}
        src={tiktokFrame(username)}
        title={`TikTok profile of ${username}`}
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
        style={{ height: height ?? 0 }}
        className={height ? "block w-full max-w-[780px]" : "invisible absolute top-0 w-full"}
      />
    </div>
  );
}
