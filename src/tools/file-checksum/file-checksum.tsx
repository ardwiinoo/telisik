"use client";

import { useState } from "react";
import { ExportJsonButton } from "@/components/export-json-button";
import { FileField, FileStatus, useOpenedFile } from "@/components/file-field";
import { Field } from "@/components/form";
import { Footnote, Notice, ValueList } from "@/components/result";
import { FileError } from "@/lib/file-error";
import { formatBytes } from "@/lib/format";
import { compare, type Checksum } from "./checksums";

/** The browser can only hash what fits in memory. */
const MAX_BYTES = 256 * 1024 * 1024;

/** In a worker, so the page stays usable with a large file. */
async function hash(file: File) {
  const worker = new Worker(new URL("./worker.ts", import.meta.url));
  try {
    const checksums = await new Promise<Checksum[] | null>((resolve) => {
      worker.onmessage = ({ data }) => resolve(data);
      worker.onerror = () => resolve(null);
      worker.postMessage(file);
    });
    if (!checksums) throw new FileError("This file could not be read. It may be too large for this device.");
    return { size: file.size, checksums };
  } finally {
    worker.terminate();
  }
}

export function FileChecksum() {
  const [expected, setExpected] = useState("");
  const { state, open } = useOpenedFile(hash, MAX_BYTES);
  const comparison = state.status === "done" ? compare(state.result.checksums, expected) : null;

  return (
    <>
      <FileField label="File" hint="Up to 256 MB." sample={{ label: "Try an example", file: "report.pdf" }} onFile={(getFile) => void open(getFile)} />
      <div className="mt-6">
        <Field
          label="Expected value, if you have one"
          value={expected}
          onChange={setExpected}
          hint="From the download page. MD5, SHA-1, SHA-256, SHA-384 or SHA-512."
          error={comparison === "invalid" ? "This is not a hash. Paste the long value of digits and the letters a to f." : undefined}
        />
      </div>
      <FileStatus state={state} loading="Calculating. A large file takes a few seconds." />
      {state.status === "done" && (
        <div key={state.turn}>
          <div aria-live="polite" className="empty:hidden">
            {comparison && comparison !== "invalid" && (
              <div className="mb-6">
                <Notice tone={comparison.tone} title={comparison.title}>
                  {comparison.text}
                </Notice>
              </div>
            )}
          </div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="min-w-0 font-mono font-medium wrap-anywhere">
              {state.name}, {formatBytes(state.result.size)}
            </h2>
            <ExportJsonButton data={{ file: state.name, size: state.result.size, ...Object.fromEntries(state.result.checksums.map(({ label, value }) => [label, value])) }} filename="telisik-checksums.json" />
          </div>
          <ValueList items={state.result.checksums} />
          <Footnote>MD5 and SHA-1 only catch accidents, because someone can make a second file with the same value. Trust SHA-256 or longer.</Footnote>
        </div>
      )}
    </>
  );
}
