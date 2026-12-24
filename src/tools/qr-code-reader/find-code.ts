import decodeQR from "qr/decode.js";
import { FileError } from "@/lib/file-error";

type Pixels = { data: Uint8ClampedArray; width: number; height: number };

const BUDGET_MS = 3_000;

const inverted = ({ data, width, height }: Pixels): Pixels => ({ data: data.map((value, i) => (i % 4 === 3 ? value : 255 - value)), width, height });

/** Reads the code in a picture. Light codes on a dark background are tried second. */
export function findCode(pixels: Pixels): string {
  for (const version of [() => pixels, () => inverted(pixels)]) {
    try {
      return decodeQR(version(), { effort: Infinity, timeLimit: BUDGET_MS });
    } catch {
      // No code in this version.
    }
  }
  throw new FileError("No QR code could be read. Crop the picture to the code, or take it again from straight above, sharp and without reflections.");
}
