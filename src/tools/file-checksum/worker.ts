import { checksumsOf } from "./checksums";

addEventListener("message", async ({ data }: MessageEvent<File>) => {
  try {
    postMessage(await checksumsOf(new Uint8Array(await data.arrayBuffer())));
  } catch {
    postMessage(null);
  }
});
