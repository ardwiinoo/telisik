/** Evenly spread, each in the middle of its part, because the first and last frame are often black. */
export const spread = (duration: number, count: number) => Array.from({ length: count }, (_, index) => ((index + 0.5) * duration) / count);

/** As in 1:02:03.450. */
export function clock(seconds: number): string {
  const total = Math.round(seconds * 1_000);
  const pad = (value: number, length = 2) => String(value).padStart(length, "0");
  const [hours, minutes] = [Math.floor(total / 3_600_000), Math.floor(total / 60_000) % 60];
  return `${hours ? `${hours}:${pad(minutes)}` : minutes}:${pad(Math.floor(total / 1_000) % 60)}.${pad(total % 1_000, 3)}`;
}

/** File names cannot hold a colon on Windows. */
export const frameName = (video: string, seconds: number) => `${video}-${clock(seconds).replaceAll(":", "-").replace(".", "-")}.png`;
