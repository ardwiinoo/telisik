"use client";

import { DownloadIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FileField, FileStatus, useOpenedFile } from "@/components/file-field";
import { Footnote, Notice, ResultSection } from "@/components/result";
import { Button } from "@/components/ui/button";
import { drawOn, fitWithin, IMAGE_TYPES, MAX_IMAGE_BYTES, openImage, pixelsOf, toBlob } from "@/lib/image";
import { saveFile, withoutEnding } from "@/lib/save-file";
import { errorLevels } from "./levels";

/** Scaling wipes out the traces, so only very large photos are made smaller. */
const LONGEST_SIDE = 5_000;

export function ErrorLevelAnalysis() {
  const { state, open } = useOpenedFile(async (file) => ({ image: await openImage(file), isJpeg: file.type === "image/jpeg" }), MAX_IMAGE_BYTES);
  return (
    <>
      <FileField label="Photo" accept={IMAGE_TYPES} hint="Best with a JPEG that comes straight from the source." sample={{ label: "Try an edited example", file: "edited.jpg" }} onFile={(getFile) => void open(getFile)} />
      <FileStatus state={state} loading="Opening the photo" />
      {state.status === "done" && <Analysis key={state.turn} name={state.name} {...state.result} />}
    </>
  );
}

function Analysis({ image, name, isJpeg }: { image: ImageBitmap; name: string; isJpeg: boolean }) {
  const [quality, setQuality] = useState(90);
  const [brightness, setBrightness] = useState(15);
  const [after, setAfter] = useState<ImageData | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [before] = useState(() => {
    const { width, height } = fitWithin(image.width, image.height, LONGEST_SIDE);
    return pixelsOf(image, width, height);
  });
  const { width, height } = before;
  const photo = useRef<HTMLCanvasElement>(null);
  const result = useRef<HTMLCanvasElement>(null);

  useEffect(() => void drawOn(photo.current!, image, width, height), [image, width, height]);

  useEffect(() => {
    let isActive = true;
    // Saving takes a moment, so it waits until the slider rests.
    const timer = setTimeout(async () => {
      try {
        const canvas = document.createElement("canvas");
        drawOn(canvas, image, width, height);
        const saved = await openImage(await toBlob(canvas, "image/jpeg", quality / 100));
        const pixels = pixelsOf(saved);
        saved.close();
        if (isActive) setAfter(pixels);
      } catch {
        if (isActive) setHasFailed(true);
      }
    }, 150);
    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [image, width, height, quality]);

  useEffect(() => {
    if (!after) return;
    const canvas = result.current!;
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")?.putImageData(new ImageData(errorLevels(before.data, after.data, brightness), width, height), 0, 0);
  }, [before, after, brightness, width, height]);

  return (
    <>
      {!isJpeg && (
        <div className="mb-6">
          <Notice tone="danger" title="This is not a JPEG">
            The method reads traces of JPEG. Screenshots and other formats have none, so the picture below says little.
          </Notice>
        </div>
      )}
      {hasFailed && <Notice tone="danger">This browser could not save the photo again. Try a smaller one.</Notice>}
      <figure>
        <canvas ref={result} role="img" aria-label="Error levels of the photo" className="block h-auto max-h-[75vh] w-auto max-w-full border bg-black" />
        <figcaption className="mt-1 text-sm text-muted-foreground">Error levels</figcaption>
      </figure>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Slider id="quality" label="Quality it is saved with" value={quality} min={50} max={99} onChange={setQuality} />
        <Slider id="brightness" label="Brightness of the result" value={brightness} min={5} max={60} onChange={setBrightness} />
      </div>
      <Button variant="outline" className="mt-4 h-10" disabled={!after} onClick={() => void toBlob(result.current!, "image/png").then((blob) => saveFile(blob, `${withoutEnding(name)}-ela.png`))}>
        <DownloadIcon aria-hidden />
        Save result
      </Button>
      <figure className="mt-6">
        <canvas ref={photo} role="img" aria-label={`The photo ${name}`} className="block h-auto max-h-[75vh] w-auto max-w-full border" />
        <figcaption className="mt-1 text-sm text-muted-foreground">The photo, to compare</figcaption>
      </figure>
      <ResultSection title="How to read it">
        <ul className="list-disc space-y-2 pl-5 text-sm leading-6">
          <li>Compare similar things: one edge with another edge, one plain area with another. They should be about equally bright.</li>
          <li>An area that is much brighter or darker than others like it was perhaps added or changed later.</li>
          <li>Edges, text and fine patterns are always brighter, and plain sky is always dark. That means nothing.</li>
          <li>A photo that was sent through a chat app or social media has been saved again as a whole, which wipes the traces out.</li>
        </ul>
      </ResultSection>
      <Footnote>This does not prove that a photo is real or fake. Look for the original and its source too.{width !== image.width && " This photo was made smaller first, so the result is less reliable."}</Footnote>
    </>
  );
}

function Slider({ id, label, value, min, max, onChange }: { id: string; label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <div>
      <div className="flex justify-between text-sm">
        <label htmlFor={id}>{label}</label>
        <span className="font-mono">{value}</span>
      </div>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} className="mt-2 w-full accent-primary" />
    </div>
  );
}
