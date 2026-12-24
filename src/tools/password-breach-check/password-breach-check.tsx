"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Notice } from "@/components/result";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { countBreaches } from "./pwned";

type State =
  | { status: "idle" | "loading" }
  | { status: "done"; count: number }
  | { status: "failed"; message: string };

export function PasswordBreachCheck() {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [state, setState] = useState<State>({ status: "idle" });
  const running = useRef<AbortController>(null);

  useEffect(() => () => running.current?.abort(), []);

  function change(value: string) {
    running.current?.abort();
    setPassword(value);
    setState({ status: "idle" });
  }

  async function check() {
    if (!password) return;
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    setState({ status: "loading" });
    try {
      const count = await countBreaches(password, controller.signal);
      if (!controller.signal.aborted) setState({ status: "done", count });
    } catch (error) {
      if (!controller.signal.aborted) setState({ status: "failed", message: (error as Error).message });
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void check();
  }

  return (
    <>
      {/* The field has no name, so the browser itself can never submit the password. */}
      <form onSubmit={onSubmit}>
        <label htmlFor="password" className="mb-2 block text-sm text-muted-foreground">
          Password to check
        </label>
        <div className="flex gap-2">
          <Input
            id="password"
            type={visible ? "text" : "password"}
            value={password}
            onChange={(event) => change(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby="password-hint"
            className="h-11 font-mono text-base md:text-base"
          />
          <Button
            variant="outline"
            aria-pressed={visible}
            aria-label="Show password"
            onClick={() => setVisible(!visible)}
            className="size-11"
          >
            {visible ? <EyeOffIcon aria-hidden /> : <EyeIcon aria-hidden />}
          </Button>
          <Button type="submit" disabled={!password} className="h-11 px-4">
            Check
          </Button>
        </div>
        <p id="password-hint" className="mt-2 text-sm text-muted-foreground">
          Your password stays here. It is turned into a 40 character hash, and only the first 5 characters are
          sent to Pwned Passwords. Hundreds of other passwords share them.
        </p>
      </form>

      <div role="status" className="mt-8">
        {state.status === "loading" && <p className="text-muted-foreground">Checking known breaches</p>}
        {state.status === "failed" && (
          <Notice tone="danger">
            <p>{state.message}</p>
            <Button variant="outline" className="mt-3" onClick={() => void check()}>
              Try again
            </Button>
          </Notice>
        )}
        {state.status === "done" &&
          (state.count > 0 ? (
            <Notice
              tone="danger"
              title={`Seen ${state.count.toLocaleString("en-US")} ${state.count === 1 ? "time" : "times"} in known breaches`}
            >
              Stop using this password everywhere. Attackers try leaked passwords first. Choose a different one for
              each account and turn on two-step verification.
            </Notice>
          ) : (
            <Notice title="Not found in known breaches">
              This does not make it a strong password. A short or common one can still be guessed, and new breaches
              keep appearing.
            </Notice>
          ))}
      </div>
    </>
  );
}
