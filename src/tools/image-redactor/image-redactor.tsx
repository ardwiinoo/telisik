"use client";

import { DownloadIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { FileField, FileStatus, useOpenedFile } from "@/components/file-field";
import { Footnote, Notice } from "@/components/result";
import { Button } from "@/components/ui/button";
import { FileError } from "@/lib/file-error";
import { drawOn, IMAGE_TYPES, MAX_IMAGE_BYTES, openImage, toBlob } from "@/lib/image";
import { saveFile, withoutEnding } from "@/lib/save-file";
import { between, middle, moved, resized, smallest, whole, type Box } from "./boxes";

export function ImageRedactor() {
  const { state, open } = useOpenedFile(async (file) => ({ image: await openImage(file), isJpeg: file.type === "image/jpeg" }), MAX_IMAGE_BYTES);
  return (
    <>
      <FileField label="Image" accept={IMAGE_TYPES} hint="JPEG, PNG or WebP. You can also paste a screenshot here." paste sample={{ label: "Try an example", file: "chat.png" }} onFile={(getFile) => void open(getFile)} />
      <FileStatus state={state} loading="Opening the image" done="The image is open. Draw boxes, or press Add box and use the arrow keys." />
      {state.status === "done" && <Editor key={state.turn} name={state.name} {...state.result} />}
      <Footnote>Only solid boxes are offered, because blurred or pixelated text can often be made readable again. The saved copy also has no hidden details such as a location.</Footnote>
    </>
  );
}

type Item = Box & { id: number };
type Drag = { id: number; start: { x: number; y: number }; box: Box | null };

function Editor({ image, name, isJpeg }: { image: ImageBitmap; name: string; isJpeg: boolean }) {
  const [boxes, setBoxes] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag>(null);
  const lastId = useRef(0);
  const added = useRef(0);
  const size = { width: image.width, height: image.height };

  useEffect(() => void drawOn(canvas.current!, image, image.width, image.height), [image]);
  useEffect(() => {
    // A box that the keyboard made is what the next keys are for.
    if (added.current) document.getElementById(`box-${added.current}`)?.focus();
    added.current = 0;
  }, [boxes]);

  const replace = (id: number, change: (box: Item) => Box) => setBoxes((all) => all.map((box) => (box.id === id ? { ...change(box), id } : box)));
  const remove = (id: number) => setBoxes((all) => all.filter((box) => box.id !== id));

  function pointAt(event: PointerEvent) {
    const { left, top, width, height } = area.current!.getBoundingClientRect();
    return { x: ((event.clientX - left) / width) * size.width, y: ((event.clientY - top) / height) * size.height };
  }
  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0) return;
    const start = pointAt(event);
    const found = Number((event.target as HTMLElement).dataset.box);
    const box = boxes.find(({ id }) => id === found) ?? null;
    drag.current = { id: box?.id ?? ++lastId.current, start, box };
    area.current!.setPointerCapture(event.pointerId);
  }
  function onPointerMove(event: PointerEvent) {
    const current = drag.current;
    if (!current) return;
    const point = pointAt(event);
    if (current.box) return replace(current.id, () => moved(current.box!, point.x - current.start.x, point.y - current.start.y, size));
    const drawn = { ...between(current.start, point, size), id: current.id };
    setBoxes((all) => [...all.filter(({ id }) => id !== current.id), drawn]);
  }
  function onPointerUp() {
    const current = drag.current;
    drag.current = null;
    // A tap makes no box.
    if (current && !current.box) setBoxes((all) => all.filter((box) => box.id !== current.id || (box.width >= smallest(size) && box.height >= smallest(size))));
  }

  function onKeyDown(event: KeyboardEvent, id: number) {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      remove(id);
      return document.getElementById("add-box")?.focus();
    }
    const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!direction) return;
    event.preventDefault();
    const step = smallest(size);
    const [dx, dy] = direction.map((part) => part * step);
    replace(id, (box) => (event.shiftKey ? resized(box, dx, dy, size) : moved(box, dx, dy, size)));
  }

  async function save() {
    setError("");
    try {
      const copy = document.createElement("canvas");
      const context = drawOn(copy, image, size.width, size.height);
      context.fillStyle = "#000";
      for (const box of boxes) {
        const { x, y, width, height } = whole(box);
        context.fillRect(x, y, width, height);
      }
      saveFile(await toBlob(copy, isJpeg ? "image/jpeg" : "image/png", 0.92), `${withoutEnding(name)}-covered.${isJpeg ? "jpg" : "png"}`);
    } catch (problem) {
      setError(problem instanceof FileError ? problem.message : "The image could not be saved. Try again.");
    }
  }

  const share = (part: number, total: number) => `${(part / total) * 100}%`;
  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground">
        Draw over what must not be seen. With the keyboard: arrow keys move a box, Shift with an arrow key changes its size, Delete removes it.
      </p>
      <div className="flex justify-center border bg-popover p-3">
        <div
          ref={area}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="relative max-w-full cursor-crosshair touch-none select-none"
        >
          <canvas ref={canvas} role="img" aria-label={`The image ${name}`} className="block h-auto max-h-[70vh] w-auto max-w-full" />
          {boxes.map((box, index) => (
            <button
              key={box.id}
              id={`box-${box.id}`}
              data-box={box.id}
              type="button"
              onKeyDown={(event) => onKeyDown(event, box.id)}
              aria-label={`Box ${index + 1}. Arrow keys move it, Shift and arrow keys change its size, Delete removes it.`}
              className="absolute cursor-move bg-black outline outline-white/40 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-primary"
              style={{ left: share(box.x, size.width), top: share(box.y, size.height), width: share(box.width, size.width), height: share(box.height, size.height) }}
            />
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button onClick={() => void save()} disabled={boxes.length === 0} className="h-10 px-4">
          <DownloadIcon aria-hidden />
          Save covered copy
        </Button>
        <Button
          id="add-box"
          variant="outline"
          className="h-10"
          onClick={() => {
            const id = ++lastId.current;
            added.current = id;
            setBoxes([...boxes, { ...middle(size), id }]);
          }}
        >
          <PlusIcon aria-hidden />
          Add box
        </Button>
        <Button variant="outline" className="h-10" disabled={boxes.length === 0} onClick={() => setBoxes(boxes.slice(0, -1))}>
          <Trash2Icon aria-hidden />
          Remove last
        </Button>
        <span role="status" className="text-sm text-muted-foreground">
          {boxes.length === 1 ? "1 box" : `${boxes.length} boxes`}
        </span>
      </div>
      {error && (
        <div className="mt-4">
          <Notice tone="danger" role="alert">
            {error}
          </Notice>
        </div>
      )}
    </>
  );
}
