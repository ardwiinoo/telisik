"use client";

import { useRef, useState, type FormEvent } from "react";
import { ExampleButton, ExternalLink, Footnote, Notice, ValueList } from "@/components/result";
import { ToolOutput, useToolRun } from "@/components/server-tool";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { callTool } from "@/lib/call-tool";
import { formatDate } from "@/lib/format";
import { ToolError } from "@/lib/tool-error";
import { hashFile } from "./hash-file";
import { INVALID_HASH, parseHash, type HashResult } from "./types";

/** EICAR, a harmless file that every antivirus flags on purpose. */
const EXAMPLE = "275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f";

type FileState = { status: "none" } | { status: "hashing"; name: string } | { status: "ready"; name: string; hash: string } | { status: "failed"; message: string };

export function FileHashChecker() {
  const [file, setFile] = useState<FileState>({ status: "none" });
  const [text, setText] = useState("");
  const [isInvalid, setIsInvalid] = useState(false);
  const latest = useRef(0);
  const { state, start, reset } = useToolRun<HashResult>((hash, signal) => callTool("file-hash-checker", { hash }, signal));

  async function choose(chosen: File) {
    const turn = ++latest.current;
    reset();
    setText("");
    setIsInvalid(false);
    setFile({ status: "hashing", name: chosen.name });
    try {
      const hash = await hashFile(chosen);
      if (turn !== latest.current) return;
      setFile({ status: "ready", name: chosen.name, hash });
      void start(hash);
    } catch (error) {
      const message = error instanceof ToolError ? error.message : "The file is too large for this browser. Paste its SHA-256 below instead.";
      if (turn === latest.current) setFile({ status: "failed", message });
    }
  }

  function check(input: string) {
    latest.current++;
    setFile({ status: "none" });
    setText(input);
    const hash = parseHash(input);
    setIsInvalid(!hash);
    if (hash) void start(hash);
    else reset();
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    check(text);
  }

  return (
    <>
      <label htmlFor="file" className="mb-2 block text-sm text-muted-foreground">
        File
      </label>
      <input
        id="file"
        type="file"
        aria-describedby="file-hint"
        onChange={(event) => {
          const chosen = event.target.files?.[0];
          if (chosen) void choose(chosen);
        }}
        className="block w-full border border-dashed border-input p-4 text-sm file:mr-4 file:h-9 file:cursor-pointer file:rounded-md file:border-0 file:bg-primary file:px-3 file:font-medium file:text-primary-foreground"
      />
      <p id="file-hint" className="mt-2 text-sm text-muted-foreground">
        Up to 256 MB. The file stays on your device. Only its SHA-256 hash is sent, not its content or name.
      </p>

      <form onSubmit={onSubmit} noValidate className="mt-6">
        <label htmlFor="hash" className="mb-2 block text-sm text-muted-foreground">
          Or paste a hash
        </label>
        <div className="flex gap-2">
          <Input
            id="hash"
            value={text}
            onChange={(event) => setText(event.target.value)}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={isInvalid}
            aria-describedby="hash-hint"
            className="h-11 font-mono text-base md:text-base"
          />
          <Button type="submit" className="h-11 px-4">
            Check
          </Button>
        </div>
        <p id="hash-hint" className="mt-2 text-sm text-muted-foreground">
          {isInvalid && (
            <span role="alert" className="block text-destructive">
              {INVALID_HASH}
            </span>
          )}
          <ExampleButton onClick={() => check(EXAMPLE)}>Try the hash of a harmless antivirus test file</ExampleButton>
        </p>
      </form>

      <div aria-live="polite" className="mt-8 empty:hidden">
        {file.status === "hashing" && <p className="text-muted-foreground">Calculating the hash of {file.name}</p>}
        {file.status === "failed" && <Notice tone="danger">{file.message}</Notice>}
        {file.status === "ready" && <ValueList items={[{ label: file.name, value: file.hash }]} />}
      </div>

      <ToolOutput
        state={state}
        onRetry={(hash) => void start(hash)}
        title={(result) => result.hash}
        filename={(result) => (result.status === "known" ? `telisik-file-${result.hash.slice(0, 12)}.json` : null)}
      >
        {(result) => <Report result={result} />}
      </ToolOutput>
    </>
  );
}

function Report({ result }: { result: HashResult }) {
  if (result.status === "unknown")
    return (
      <>
        <Notice title="Never seen before">
          VirusTotal does not know this file. That is neither good nor bad: your own documents are unknown too, and so is brand new malware. Do
          not open a program from someone you do not trust.
        </Notice>
        <Footnote checkedAt={result.checkedAt} />
      </>
    );
  const { flagged, engines, threat, type, analysedAt, sha256 } = result;
  const rows = [
    ["Flagged by", `${flagged} of ${engines} antivirus engines`],
    ["Threat name", threat],
    ["File type", type],
    ["Last analysed", analysedAt && formatDate(analysedAt)],
  ].flatMap(([label, value]) => (value ? [{ label: label!, value }] : []));
  return (
    <>
      {flagged === 0 && (
        <Notice title="No engine flags this file">New malware is often not recognised yet, so this is a good sign but no guarantee.</Notice>
      )}
      {flagged > 0 && flagged < 5 && (
        <Notice tone="danger" title="A few engines flag this file">
          It can be a false alarm, which is common for small or new programs. Do not open it until you are sure where it came from.
        </Notice>
      )}
      {flagged >= 5 && (
        <Notice tone="danger" title="This file is known as malware">
          Do not open it. Delete it, and scan your device if you already did open it.
        </Notice>
      )}
      <div className="mt-6">
        <ValueList items={rows} />
      </div>
      <Footnote checkedAt={result.checkedAt}>
        <ExternalLink href={`https://www.virustotal.com/gui/file/${sha256}`}>Full report on VirusTotal</ExternalLink>
      </Footnote>
    </>
  );
}
