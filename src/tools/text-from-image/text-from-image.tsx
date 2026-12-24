"use client";

import { useEffect, useRef, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { FileField, FileStatus, useOpenedFile } from "@/components/file-field";
import { Footnote, Notice } from "@/components/result";
import { Textarea } from "@/components/ui/textarea";
import { FileError } from "@/lib/file-error";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/image";
import { createReader, type Progress, type Recognised } from "./recognise";

export function TextFromImage() {
  const [progress, setProgress] = useState<Progress>({ step: "Opening the image", share: 0 });
  const reader = useRef<ReturnType<typeof createReader>>(null);
  useEffect(
    () => () => {
      reader.current?.close();
      reader.current = null;
    },
    [],
  );
  const { state, open } = useOpenedFile(async (file) => {
    setProgress({ step: "Opening the image", share: 0 });
    reader.current ??= createReader(setProgress);
    return reader.current.read(file).catch((error: unknown) => {
      throw error instanceof FileError ? error : new FileError("The text could not be read. Check your connection, because the first time needs a download, then try again.");
    });
  }, MAX_IMAGE_BYTES);

  return (
    <>
      <FileField label="Image" accept={IMAGE_TYPES} hint="Reads Indonesian and English. You can also paste a screenshot here. The first time downloads about 8 MB from this site." paste sample={{ label: "Try an example", file: "chat.png" }} onFile={(getFile) => void open(getFile)} />
      {state.status === "loading" ? (
        <div className="mt-8">
          <p role="status" className="text-muted-foreground">
            {progress.step}
          </p>
          <progress aria-label={progress.step} value={progress.share} max={1} className="mt-2 block h-1 w-full appearance-none [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary" />
        </div>
      ) : (
        <FileStatus state={state} done="The text is ready" />
      )}
      {state.status === "done" && <Result key={state.turn} {...state.result} />}
      <Footnote>The image is not sent anywhere. Handwriting, decorative letters and photos taken at an angle are often read wrongly.</Footnote>
    </>
  );
}

function Result({ text: recognised, confidence }: Recognised) {
  const [text, setText] = useState(recognised);
  if (!recognised) return <Notice title="No text found">Try a sharper image, or cut out only the part with the text.</Notice>;
  return (
    <>
      {confidence < 70 && (
        <div className="mb-4">
          <Notice tone="danger" title="Probably with mistakes">
            The letters were hard to read. Compare the text with the image.
          </Notice>
        </div>
      )}
      <label htmlFor="text" className="mb-2 block text-sm text-muted-foreground">
        Text, which you can correct here
      </label>
      <Textarea id="text" value={text} onChange={(event) => setText(event.target.value)} spellCheck={false} autoComplete="off" className="field-sizing-content min-h-40 font-mono text-base leading-7 md:text-sm md:leading-7" />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>Confidence {confidence}%. Check numbers and addresses yourself.</span>
        <CopyButton value={text} what="text" />
      </div>
    </>
  );
}
