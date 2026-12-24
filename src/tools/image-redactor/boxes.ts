/** An area in pixels of the image. */
export type Box = { x: number; y: number; width: number; height: number };
export type Size = { width: number; height: number };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));
/** Small enough for one letter, large enough to grab. */
export const smallest = ({ width, height }: Size) => Math.max(4, Math.round(Math.min(width, height) / 100));

/** The box between two points, whichever comes first. */
export function between(from: { x: number; y: number }, to: { x: number; y: number }, size: Size): Box {
  const [x1, x2] = [from.x, to.x].map((x) => clamp(x, 0, size.width)).sort((a, b) => a - b);
  const [y1, y2] = [from.y, to.y].map((y) => clamp(y, 0, size.height)).sort((a, b) => a - b);
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
}

export const moved = (box: Box, dx: number, dy: number, size: Size): Box => ({ ...box, x: clamp(box.x + dx, 0, size.width - box.width), y: clamp(box.y + dy, 0, size.height - box.height) });

export const resized = (box: Box, dw: number, dh: number, size: Size): Box => ({
  ...box,
  width: clamp(box.width + dw, smallest(size), size.width - box.x),
  height: clamp(box.height + dh, smallest(size), size.height - box.y),
});

/** A new box for the keyboard, in the middle. */
export function middle({ width, height }: Size): Box {
  const box = { width: Math.round(width / 4), height: Math.round(height / 8) };
  return { x: Math.round((width - box.width) / 2), y: Math.round((height - box.height) / 2), ...box };
}

/** Whole pixels, rounded outwards, so no half covered edge shows what is below. */
export function whole({ x, y, width, height }: Box): Box {
  const [left, top] = [Math.floor(x), Math.floor(y)];
  return { x: left, y: top, width: Math.ceil(x + width) - left, height: Math.ceil(y + height) - top };
}
