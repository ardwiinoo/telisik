import { FileError } from "@/lib/file-error";
import { drawOn, fitWithin } from "@/lib/image";
import { clock, spread } from "./moments";

export type OpenedVideo = { url: string; duration: number; width: number; height: number };

const WAIT_MS = 20_000;

/** Waits for something the video does, and gives up when it reports an error or stays silent. */
function until(video: HTMLVideoElement, event: string, start: () => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const listening = new AbortController();
    const end = (finish: () => void) => () => {
      clearTimeout(timer);
      listening.abort();
      finish();
    };
    const fail = end(() => reject(new FileError("This browser cannot play the video. MP4 with H.264 and WebM work almost everywhere, so convert it first.")));
    const timer = setTimeout(fail, WAIT_MS);
    video.addEventListener(event, end(resolve), { signal: listening.signal });
    video.addEventListener("error", fail, { signal: listening.signal });
    start();
  });
}

const seek = (video: HTMLVideoElement, time: number) => until(video, "seeked", () => void (video.currentTime = time));

async function load(url: string): Promise<HTMLVideoElement> {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  await until(video, "loadeddata", () => void (video.src = url));
  return video;
}

export async function openVideo(file: File): Promise<OpenedVideo> {
  const url = URL.createObjectURL(file);
  try {
    const video = await load(url);
    if (!video.videoWidth) throw new FileError("This file has sound but no picture that this browser can show.");
    // Recordings made by a browser do not say how long they are. Going far past the end finds out.
    if (!Number.isFinite(video.duration)) await seek(video, 1e7);
    const duration = Number.isFinite(video.duration) ? video.duration : video.currentTime;
    return { url, duration, width: video.videoWidth, height: video.videoHeight };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export type Thumbnail = { time: number; label: string; canvas: HTMLCanvasElement };

/** Small pictures from the whole video, one by one, until the caller stops asking. */
export async function* overview({ url, duration, width, height }: OpenedVideo, count: number): AsyncGenerator<Thumbnail> {
  const video = await load(url);
  const size = fitWithin(width, height, 320);
  try {
    if (!Number.isFinite(video.duration)) await seek(video, 1e7);
    for (const time of spread(duration, count)) {
      await seek(video, time);
      const canvas = document.createElement("canvas");
      drawOn(canvas, video, size.width, size.height);
      yield { time, label: clock(time), canvas };
    }
  } finally {
    video.removeAttribute("src");
    video.load();
  }
}
