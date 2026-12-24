"use client";

import { useEffect, useRef, useState } from "react";
import { ExportJsonButton } from "@/components/export-json-button";
import { FileField, FileStatus, useOpenedFile } from "@/components/file-field";
import { ExampleButton, Footnote, Notice, ResultSection, ValueList } from "@/components/result";
import { formatBytes } from "@/lib/format";
import { drawOn, fitWithin, IMAGE_TYPES, MAX_IMAGE_BYTES, openImage, pixelsOf } from "@/lib/image";
import { differenceOf, fingerprint, judge, similarity } from "./compare";

/** Large enough to see small edits, small enough for a phone. */
const LONGEST_SIDE = 2_000;

type Opened = { file: File; image: ImageBitmap; bytes: Uint8Array };
const openBoth = async (file: File): Promise<Opened> => ({ file, image: await openImage(file), bytes: new Uint8Array(await file.arrayBuffer()) });

const sample = (name: string) => async () => new File([await (await fetch(`/samples/${name}`)).blob()], name, { type: "image/jpeg" });

export function ImageCompare() {
  const first = useOpenedFile(openBoth, MAX_IMAGE_BYTES);
  const second = useOpenedFile(openBoth, MAX_IMAGE_BYTES);
  const sides = [
    { label: "First image", ...first },
    { label: "Second image", ...second },
  ];
  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2">
        {sides.map(({ label, state, open }) => (
          <div key={label} className="min-w-0">
            <FileField label={label} accept={IMAGE_TYPES} hint="JPEG, PNG or WebP." onFile={(getFile) => void open(getFile)} />
            <FileStatus state={state} loading="Opening the image" done={`${label} is open`} />
          </div>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        <ExampleButton
          onClick={() => {
            void first.open(sample("original.jpg"));
            void second.open(sample("edited.jpg"));
          }}
        >
          Try an example
        </ExampleButton>
      </p>
      {first.state.status === "done" && second.state.status === "done" && <Result key={`${first.state.turn} ${second.state.turn}`} a={first.state.result} b={second.state.result} />}
    </>
  );
}

function compareBoth(a: Opened, b: Opened) {
  // At the size of the smaller one, because detail that it has lost would count as a difference.
  const smaller = a.image.width <= b.image.width ? a.image : b.image;
  const { width, height } = fitWithin(smaller.width, smaller.height, LONGEST_SIDE);
  const [first, second] = [pixelsOf(a.image, width, height), pixelsOf(b.image, width, height)];
  const difference = differenceOf(first, second);
  const alike = similarity(fingerprint(first), fingerprint(second));
  const isSameSize = a.image.width === b.image.width && a.image.height === b.image.height;
  const isSameFile = a.bytes.length === b.bytes.length && a.bytes.every((byte, index) => byte === b.bytes[index]);
  return { width, height, difference, alike, isSameSize, isShrunk: width !== smaller.width, verdict: judge({ isSameFile, isSameSize, difference, alike }) };
}

const percent = (share: number) => (share > 0 && share < 0.0001 ? "less than 0.01%" : `${(share * 100).toFixed(share < 0.1 ? 2 : 0)}%`);

function Result({ a, b }: { a: Opened; b: Opened }) {
  const [{ width, height, difference, alike, isSameSize, isShrunk, verdict }] = useState(() => compareBoth(a, b));
  const map = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = map.current;
    if (!canvas) return;
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")?.putImageData(new ImageData(difference.map, width, height), 0, 0);
  }, [width, height, difference]);

  const rows = [
    { label: "Size of the first", value: `${a.image.width} x ${a.image.height}, ${formatBytes(a.file.size)}` },
    { label: "Size of the second", value: `${b.image.width} x ${b.image.height}, ${formatBytes(b.file.size)}` },
    { label: "Look alike", value: percent(alike) },
    { label: "Pixels that differ", value: percent(difference.changed) },
  ];
  return (
    <>
      <div role="status" className="mt-8">
        <Notice tone={verdict.tone} title={verdict.title}>
          {verdict.text}
        </Notice>
      </div>
      <div className="mt-6">
        <ValueList items={rows} />
      </div>
      {!difference.isExact && (
        <ResultSection title="Where they differ">
          <canvas ref={map} role="img" aria-label={`Differences marked in red, ${percent(difference.changed)} of the picture`} className="block h-auto max-h-[70vh] w-auto max-w-full border" />
          <p className="mt-2 text-sm text-muted-foreground">Red marks what differs. The rest is the first image in grey.</p>
        </ResultSection>
      )}
      <ResultSection title="Side by side">
        <div className="grid gap-3 sm:grid-cols-2">
          {[a, b].map((side, index) => (
            <Picture key={index} {...side} />
          ))}
        </div>
      </ResultSection>
      <div className="mt-6">
        <ExportJsonButton data={{ first: a.file.name, second: b.file.name, conclusion: verdict.title, similarity: alike, changedPixels: difference.changed, sizes: rows.slice(0, 2).map(({ value }) => value) }} filename="telisik-image-compare.json" />
      </div>
      <Footnote>
        {!isSameSize && "The sizes differ, so the larger image was scaled to the smaller one. "}
        {isShrunk && "Large images are compared at a smaller size, so tiny edits can be missed. "}
        Differences that saving as JPEG usually causes are left out.
      </Footnote>
    </>
  );
}

function Picture({ image, file }: Opened) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const { width, height } = fitWithin(image.width, image.height, 1_000);
    drawOn(canvas.current!, image, width, height);
  }, [image]);
  return (
    <figure className="min-w-0">
      <canvas ref={canvas} role="img" aria-label={file.name} className="block h-auto w-full border" />
      <figcaption className="mt-1 font-mono text-xs wrap-anywhere text-muted-foreground">{file.name}</figcaption>
    </figure>
  );
}
