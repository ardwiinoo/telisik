"use client";

import { RefreshCwIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { generatePassword, MAX_LENGTH, MIN_LENGTH, SETS, strengthBits, type Options, type SetName } from "./generate";

const SET_LABELS: Record<SetName, string> = {
  lowercase: "Lowercase (a-z)",
  uppercase: "Uppercase (A-Z)",
  digits: "Digits (0-9)",
  symbols: "Symbols (!@#$)",
};
const SET_NAMES = Object.keys(SETS) as SetName[];
const DEFAULTS: Options = { length: 20, sets: SET_NAMES, avoidLookalikes: false };

export function PasswordGenerator() {
  const [options, setOptions] = useState(DEFAULTS);
  // Empty until the page runs in the browser, so no password is ever made on the server.
  const [password, setPassword] = useState("");

  useEffect(() => {
    const frame = requestAnimationFrame(() => setPassword(generatePassword(DEFAULTS)));
    return () => cancelAnimationFrame(frame);
  }, []);

  function update(change: Partial<Options>) {
    const next = { ...options, ...change };
    setOptions(next);
    setPassword(generatePassword(next));
  }

  function toggle(name: SetName) {
    const sets = SET_NAMES.filter((set) => (set === name) !== options.sets.includes(set));
    if (sets.length > 0) update({ sets });
  }

  return (
    <>
      <div className="border bg-popover p-4">
        <output
          aria-label="Generated password"
          aria-live="polite"
          className="block min-h-14 font-mono text-lg leading-7 break-all"
        >
          {password}
        </output>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button onClick={() => update({})}>
            <RefreshCwIcon aria-hidden />
            Generate
          </Button>
          <CopyButton value={password} what="password" />
          <span className="ml-auto text-sm text-muted-foreground">About {strengthBits(options)} bits</span>
        </div>
      </div>

      <div className="mt-8">
        <div className="flex justify-between text-sm">
          <label htmlFor="length">Length</label>
          <span className="font-mono">{options.length}</span>
        </div>
        <input
          id="length"
          type="range"
          min={MIN_LENGTH}
          max={MAX_LENGTH}
          value={options.length}
          onChange={(event) => update({ length: Number(event.target.value) })}
          className="mt-2 w-full accent-primary"
        />
      </div>

      <fieldset className="mt-6">
        <legend className="mb-1 text-sm text-muted-foreground">Characters</legend>
        {SET_NAMES.map((name) => {
          const checked = options.sets.includes(name);
          return (
            <Checkbox
              key={name}
              label={SET_LABELS[name]}
              checked={checked}
              disabled={checked && options.sets.length === 1}
              onChange={() => toggle(name)}
            />
          );
        })}
        <Checkbox
          label="Leave out lookalikes (l, 1, I, O, 0)"
          checked={options.avoidLookalikes}
          onChange={() => update({ avoidLookalikes: !options.avoidLookalikes })}
        />
      </fieldset>

      <p className="mt-6 text-sm text-muted-foreground">
        Above 80 bits is out of reach for guessing. Save the password in a password manager, because it is gone once
        you close this page.
      </p>
    </>
  );
}

function Checkbox({ label, ...props }: { label: string } & Omit<React.ComponentProps<"input">, "type">) {
  return (
    <label className="flex min-h-9 items-center gap-3 text-sm">
      <input type="checkbox" className="size-4 accent-primary" {...props} />
      {label}
    </label>
  );
}
