import { findMatches } from "./match";

addEventListener("message", ({ data }: MessageEvent<{ pattern: string; text: string }>) => postMessage(findMatches(data.pattern, data.text)));
