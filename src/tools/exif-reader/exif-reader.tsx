"use client";

import { DownloadIcon } from "lucide-react";
import { useRef, useState } from "react";
import { ExportJsonButton } from "@/components/export-json-button";
import { ExampleButton, Notice, ResultSection, ValueList } from "@/components/result";
import { Button } from "@/components/ui/button";
import { readMetadata, type Metadata } from "./read";
import { DamagedPhotoError, detectFormat, stripMetadata, type PhotoFormat } from "./strip";

const MAX_BYTES = 50 * 1024 * 1024;
const UNSUPPORTED = "Choose a JPEG, PNG, WebP or HEIC photo of up to 50 MB.";

type Photo = { name: string; format: PhotoFormat; bytes: Uint8Array<ArrayBuffer>; metadata: Metadata | null };
type State = { status: "idle" | "loading" } | { status: "failed"; message: string } | { status: "done"; photo: Photo };

export function ExifReader() {
  const [state, setState] = useState<State>({ status: "idle" });
  const latest = useRef(0);

  async function open(getFile: () => Promise<File>) {
    const turn = ++latest.current;
    setState({ status: "loading" });
    const next = await readPhoto(getFile).catch(
      (): State => ({ status: "failed", message: "The photo could not be opened. Try choosing it again." }),
    );
    if (turn === latest.current) setState(next);
  }

  async function sample() {
    const response = await fetch("/samples/photo.jpg");
    if (!response.ok) throw new Error();
    return new File([await response.blob()], "sample.jpg");
  }

  return (
    <>
      <label
        htmlFor="photo"
        className="mb-2 block text-sm text-muted-foreground"
      >
        Photo
      </label>
      <input
        id="photo"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
        aria-describedby="photo-hint"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void open(async () => file);
        }}
        className="block w-full border border-dashed border-input p-4 text-sm file:mr-4 file:h-9 file:cursor-pointer file:rounded-md file:border-0 file:bg-primary file:px-3 file:font-medium file:text-primary-foreground"
      />
      <p id="photo-hint" className="mt-2 text-sm text-muted-foreground">
        JPEG, PNG, WebP or HEIC, up to 50 MB.{" "}
        <ExampleButton onClick={() => void open(sample)}>Try a sample photo</ExampleButton>
      </p>

      <div aria-live="polite" className="mt-8">
        {state.status === "loading" && <p className="text-muted-foreground">Reading the photo</p>}
        {state.status === "failed" && <Notice tone="danger">{state.message}</Notice>}
        {state.status === "done" && <Summary photo={state.photo} />}
      </div>
      {state.status === "done" && <Details photo={state.photo} />}
    </>
  );
}

async function readPhoto(getFile: () => Promise<File>): Promise<State> {
  const file = await getFile();
  if (file.size > MAX_BYTES) return { status: "failed", message: UNSUPPORTED };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = detectFormat(bytes);
  if (!format) return { status: "failed", message: UNSUPPORTED };
  // Unreadable metadata can still be removed, so it does not stop the rest.
  const metadata = await readMetadata(bytes).catch(() => null);
  return { status: "done", photo: { name: file.name, format, bytes, metadata } };
}

function Summary({ photo: { metadata } }: { photo: Photo }) {
  if (!metadata)
    return <Notice tone="danger">This photo has metadata that could not be read. It may be damaged.</Notice>;
  if (metadata.location)
    return (
      <Notice tone="danger" title="This photo reveals a location">
        Anyone who gets the original file can see where it was taken. Many chat apps remove this, but sending it as a
        document or by email does not.
      </Notice>
    );
  if (metadata.groups.length === 0)
    return <Notice title="No metadata found">There is nothing hidden in this photo that this tool can read.</Notice>;
  return <Notice title="No location found">The photo does carry other details, listed below.</Notice>;
}

function Details({ photo }: { photo: Photo }) {
  const { metadata, name } = photo;
  const location = metadata?.location;
  const hasMetadata = !metadata || location || metadata.groups.length > 0;
  return (
    <>
      {hasMetadata && <CleanCopy photo={photo} />}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-sm wrap-anywhere">{name}</p>
        {metadata && <ExportJsonButton data={{ file: name, ...metadata }} filename="telisik-photo-metadata.json" />}
      </div>
      {location && (
        <ResultSection title="Location">
          <ValueList
            items={[
              { label: "Latitude", value: location.latitude.toFixed(6) },
              { label: "Longitude", value: location.longitude.toFixed(6) },
              ...(location.altitude === undefined ? [] : [{ label: "Altitude", value: `${Math.round(location.altitude)} m` }]),
            ]}
          />
        </ResultSection>
      )}
      {metadata?.groups.map((group) => (
        <ResultSection key={group.name} title={group.name}>
          <ValueList items={group.tags.map((tag) => ({ label: tag.name, value: tag.value }))} />
        </ResultSection>
      ))}
    </>
  );
}

function CleanCopy({ photo: { name, format, bytes } }: { photo: Photo }) {
  const [failed, setFailed] = useState(false);
  if (format === "heic")
    return (
      <p className="mt-4 text-sm text-muted-foreground">
        Removing metadata is not supported for HEIC. Convert the photo to JPEG first, then open it here again.
      </p>
    );
  if (failed)
    return (
      <p role="alert" className="mt-4 text-sm text-destructive">
        A clean copy cannot be made because the file is damaged or incomplete, so some metadata could be left behind.
      </p>
    );

  function download() {
    let clean;
    try {
      clean = stripMetadata(bytes, format as Exclude<PhotoFormat, "heic">);
    } catch (error) {
      if (!(error instanceof DamagedPhotoError)) throw error;
      return setFailed(true);
    }
    const url = URL.createObjectURL(new Blob([clean], { type: `image/${format}` }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${name.replace(/\.[^.]*$/, "")}-clean.${format === "jpeg" ? "jpg" : format}`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mt-4">
      <Button onClick={download}>
        <DownloadIcon aria-hidden />
        Download clean copy
      </Button>
      <p className="mt-2 text-sm text-muted-foreground">
        Same image quality. Only the orientation and colour profile are kept.
      </p>
    </div>
  );
}
