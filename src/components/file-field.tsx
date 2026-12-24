"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ExampleButton, Notice } from "@/components/result";
import { FileError } from "@/lib/file-error";

type Sample = { /** Text of the button. */ label: string; /** A file in public/samples. */ file: string; /** The name it pretends to have. */ name?: string };
type Props = { label: string; accept?: string; hint: ReactNode; sample?: Sample; /** Also takes an image from the clipboard. */ paste?: boolean; onFile: (getFile: () => Promise<File>) => void };

/** Chooses one file. A file can also be dropped on it. */
export function FileField({ label, accept, hint, sample, paste = false, onFile }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef(onFile);
  useEffect(() => void (latest.current = onFile));

  useEffect(() => {
    if (!paste) return;
    function onPaste(event: ClipboardEvent) {
      const file = Array.from(event.clipboardData?.files ?? []).find(({ type }) => type.startsWith("image/"));
      if (!file) return;
      event.preventDefault();
      if (input.current) input.current.value = "";
      latest.current(async () => file);
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [paste]);

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm text-muted-foreground">
        {label}
      </label>
      {/* It has no name, so a form can never send the file. */}
      <input
        ref={input}
        id={id}
        type="file"
        accept={accept}
        aria-describedby={`${id}-hint`}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(async () => file);
        }}
        className="block w-full border border-dashed border-input p-4 text-sm file:mr-4 file:h-9 file:cursor-pointer file:rounded-md file:border-0 file:bg-primary file:px-3 file:font-medium file:text-primary-foreground"
      />
      <p id={`${id}-hint`} className="mt-2 text-sm text-muted-foreground">
        {hint}{" "}
        {sample && (
          <ExampleButton
            onClick={() => {
              if (input.current) input.current.value = "";
              onFile(() => fetchSample(sample));
            }}
          >
            {sample.label}
          </ExampleButton>
        )}
      </p>
    </div>
  );
}

async function fetchSample({ file, name = file }: Sample): Promise<File> {
  const response = await fetch(`/samples/${file}`).catch(() => null);
  if (!response?.ok) throw new FileError("The example could not be loaded. Check your connection, then try again.");
  const blob = await response.blob();
  return new File([blob], name, { type: blob.type });
}

type Opened<Result> = { status: "idle" | "loading" } | { status: "failed"; message: string } | { status: "done"; name: string; result: Result; turn: number };

/** Opens one file at a time. A newer file replaces an older one that is still being read. */
export function useOpenedFile<Result>(read: (file: File) => Promise<Result>, maxBytes: number) {
  const [state, setState] = useState<Opened<Result>>({ status: "idle" });
  const turn = useRef(0);
  const latest = useRef(read);
  useEffect(() => void (latest.current = read));

  const open = useCallback(
    async (getFile: () => Promise<File>) => {
      const current = ++turn.current;
      setState({ status: "loading" });
      const next = await (async (): Promise<Opened<Result>> => {
        try {
          const file = await getFile();
          if (file.size === 0) throw new FileError("This file is empty.");
          if (file.size > maxBytes) throw new FileError(`This file is too large. The limit is ${Math.round(maxBytes / 1024 / 1024)} MB.`);
          return { status: "done", name: file.name, result: await latest.current(file), turn: current };
        } catch (error) {
          return { status: "failed", message: error instanceof FileError ? error.message : "This file could not be read. Try choosing it again." };
        }
      })();
      if (current === turn.current) setState(next);
    },
    [maxBytes],
  );
  return { state, open };
}

/** Says that the file is being read, or why it could not be. */
export function FileStatus({ state, loading = "Reading the file", done }: { state: Opened<unknown>; loading?: string; /** For screen readers. */ done?: string }) {
  return (
    <div aria-live="polite" className="mt-8 empty:hidden">
      {state.status === "loading" && <p className="text-muted-foreground">{loading}</p>}
      {state.status === "failed" && <Notice tone="danger">{state.message}</Notice>}
      {state.status === "done" && <p className="sr-only">{done ?? `Results for ${state.name} are ready`}</p>}
    </div>
  );
}
