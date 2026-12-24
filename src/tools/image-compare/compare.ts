export type Pixels = { data: Uint8ClampedArray; width: number; height: number };

/** Differences up to this, of 255, are what saving as JPEG does. */
export const TOLERANCE = 24;

export type Difference = {
  /** Share of the pixels that differ visibly, from 0 to 1. */
  changed: number;
  /** Not a single value differs. */
  isExact: boolean;
  /** Mean difference of all pixels, from 0 to 1. */
  mean: number;
  /** The first image in dim grey, with the differences in red. */
  map: Uint8ClampedArray<ArrayBuffer>;
};

const brightness = (data: Uint8ClampedArray, at: number) => 0.299 * data[at] + 0.587 * data[at + 1] + 0.114 * data[at + 2];

/** Both images must have the same size. */
export function differenceOf(a: Pixels, b: Pixels): Difference {
  const map = new Uint8ClampedArray(a.data.length);
  let changed = 0;
  let sum = 0;
  for (let at = 0; at < a.data.length; at += 4) {
    let most = 0;
    for (let channel = 0; channel < 4; channel++) most = Math.max(most, Math.abs(a.data[at + channel] - b.data[at + channel]));
    sum += most;
    const isChanged = most > TOLERANCE;
    if (isChanged) changed++;
    const grey = 20 + brightness(a.data, at) * 0.3;
    map[at] = isChanged ? 255 : grey;
    map[at + 1] = isChanged ? 70 : grey;
    map[at + 2] = isChanged ? 60 : grey;
    map[at + 3] = 255;
  }
  const pixels = a.data.length / 4;
  return { changed: changed / pixels, isExact: sum === 0, mean: sum / pixels / 255, map };
}

const COLUMNS = 9;
const ROWS = 8;

/**
 * 64 bits that say where a picture gets brighter from left to right, over 9 by 8 areas.
 * It takes the mean of every pixel in an area, because scaling in the browser skips some of them.
 */
export function fingerprint({ data, width, height }: Pixels): boolean[] {
  const sums = new Float64Array(COLUMNS * ROWS);
  const counts = new Uint32Array(COLUMNS * ROWS);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const area = Math.floor((y * ROWS) / height) * COLUMNS + Math.floor((x * COLUMNS) / width);
      sums[area] += brightness(data, (y * width + x) * 4);
      counts[area]++;
    }
  const mean = (area: number) => sums[area] / (counts[area] || 1);
  return Array.from({ length: (COLUMNS - 1) * ROWS }, (_, index) => {
    const area = Math.floor(index / (COLUMNS - 1)) * COLUMNS + (index % (COLUMNS - 1));
    return mean(area) < mean(area + 1);
  });
}

/** From 0 to 1. Unrelated pictures come out around a half. */
export const similarity = (a: boolean[], b: boolean[]) => a.filter((bit, index) => bit === b[index]).length / a.length;

export type Verdict = { tone: "danger" | "accent" | "neutral"; title: string; text: string };
export function judge({ isSameFile, isSameSize, difference, alike }: { isSameFile: boolean; isSameSize: boolean; difference: Difference; alike: number }): Verdict {
  if (isSameFile) return { tone: "accent", title: "The same file", text: "Every byte is equal, also the hidden details." };
  if (isSameSize && difference.isExact) return { tone: "accent", title: "The same picture in another file", text: "Every pixel is equal. Only the format or the hidden details differ." };
  if (alike >= 0.85 && difference.mean < 0.2)
    return difference.changed < 0.001
      ? { tone: "accent", title: "The same picture, saved again", text: "The small differences come from another size or quality." }
      : { tone: "danger", title: "The same picture with differences", text: "Look at the marked places below. They can come from editing, and along sharp edges also from another quality." };
  return { tone: "neutral", title: "Different pictures", text: "They do not look alike. A cropped, turned or mirrored copy also ends up here." };
}
