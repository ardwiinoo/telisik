"use client";

import { DownloadIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FileField, FileStatus, useOpenedFile } from "@/components/file-field";
import { Footnote, Notice, ResultSection } from "@/components/result";
import { Button } from "@/components/ui/button";
import { FileError } from "@/lib/file-error";
import { drawOn, toBlob } from "@/lib/image";
import { saveFile, withoutEnding } from "@/lib/save-file";
import { clock, frameName } from "./moments";
import { openVideo, overview, type OpenedVideo, type Thumbnail } from "./video";

/** It is played from the disk and never held in memory as a whole. */
const MAX_BYTES = 4_096 * 1024 * 1024;
const OVERVIEW = 12;
/** A frame at the usual 30 a second. Videos do not tell the browser their own rate. */
const FRAME = 1 / 30;
const STEPS = [
  { label: "-1 second", by: -1 },
  { label: "-1 frame", by: -FRAME },
  { label: "+1 frame", by: FRAME },
  { label: "+1 second", by: 1 },
];

export function VideoFrames() {
  const { state, open } = useOpenedFile(openVideo, MAX_BYTES);
  return (
    <>
      <FileField label="Video" accept="video/*" hint="MP4 or WebM, up to 4 GB." sample={{ label: "Try an example", file: "clip.webm" }} onFile={(getFile) => void open(getFile)} />
      <FileStatus state={state} loading="Opening the video" done="The video is open" />
      {state.status === "done" && <Player key={state.turn} name={state.name} video={state.result} />}
      <Footnote>Pick a sharp frame that shows a sign or a building, then use it in a reverse image search. Frames are saved at the full size of the video.</Footnote>
    </>
  );
}

function Player({ name, video }: { name: string; video: OpenedVideo }) {
  const player = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [message, setMessage] = useState<{ tone: "danger" | "accent"; text: string } | null>(null);
  const [thumbnails, setThumbnails] = useState<Thumbnail[]>([]);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isActive = true;
    void (async () => {
      try {
        for await (const thumbnail of overview(video, OVERVIEW)) {
          if (!isActive) return;
          setThumbnails((all) => [...all, thumbnail]);
        }
      } catch {
        if (isActive) setHasFailed(true);
      }
    })();
    return () => {
      isActive = false;
      setThumbnails([]);
    };
  }, [video]);

  function goTo(next: number) {
    const element = player.current!;
    element.pause();
    element.currentTime = Math.min(Math.max(next, 0), video.duration);
  }

  async function save() {
    const element = player.current!;
    element.pause();
    const moment = element.currentTime;
    try {
      const canvas = document.createElement("canvas");
      drawOn(canvas, element, video.width, video.height);
      const file = frameName(withoutEnding(name), moment);
      saveFile(await toBlob(canvas, "image/png"), file);
      setMessage({ tone: "accent", text: `Saved ${file}` });
    } catch (error) {
      setMessage({ tone: "danger", text: error instanceof FileError ? error.message : "This frame could not be saved. Try another one." });
    }
  }

  return (
    <>
      <video
        ref={player}
        src={video.url}
        controls
        muted
        playsInline
        preload="auto"
        aria-label={`The video ${name}`}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onSeeked={(event) => setTime(event.currentTarget.currentTime)}
        className="block max-h-[70vh] w-full border bg-black"
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {STEPS.map(({ label, by }) => (
          <Button key={label} variant="outline" className="h-10 font-mono" onClick={() => goTo(player.current!.currentTime + by)}>
            {label}
          </Button>
        ))}
        <span className="font-mono text-sm text-muted-foreground">
          {clock(time)} of {clock(video.duration)}
        </span>
      </div>
      <Button className="mt-3 h-10 px-4" onClick={() => void save()}>
        <DownloadIcon aria-hidden />
        Save this frame
      </Button>
      <span className="ml-3 text-sm text-muted-foreground">
        {video.width} x {video.height}
      </span>
      <div aria-live="polite" className="mt-4 empty:hidden">
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
      </div>
      <ResultSection title="Overview">
        {hasFailed && <p className="mb-3 text-sm text-muted-foreground">Not every picture of the overview could be made.</p>}
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {thumbnails.map(({ time: moment, label, canvas }) => (
            <li key={moment}>
              <button
                type="button"
                aria-label={`Go to ${label}`}
                onClick={() => {
                  goTo(moment);
                  player.current?.scrollIntoView({ block: "center" });
                }}
                className="block w-full border text-left hover:border-primary"
              >
                <Still source={canvas} />
                <span className="block px-2 py-1 font-mono text-xs">{label}</span>
              </button>
            </li>
          ))}
        </ul>
      </ResultSection>
    </>
  );
}

function Still({ source }: { source: HTMLCanvasElement }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => void drawOn(canvas.current!, source, source.width, source.height), [source]);
  return <canvas ref={canvas} aria-hidden className="block h-auto w-full bg-black" />;
}
