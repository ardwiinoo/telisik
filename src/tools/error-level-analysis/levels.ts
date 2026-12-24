/** How far each value moved when the picture was saved again, made brighter to be visible. */
export function errorLevels(before: Uint8ClampedArray, after: Uint8ClampedArray, brightness: number): Uint8ClampedArray<ArrayBuffer> {
  const levels = new Uint8ClampedArray(before.length);
  for (let at = 0; at < before.length; at++) levels[at] = at % 4 === 3 ? 255 : Math.abs(before[at] - after[at]) * brightness;
  return levels;
}
