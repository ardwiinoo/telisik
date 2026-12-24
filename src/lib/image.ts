import { FileError } from "./file-error";

// Needs a browser. The arithmetic on pixels lives with the tools, where it can be tested.

export const IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp";
export const MAX_IMAGE_BYTES = 50 * 1024 * 1024;
/** Phones run out of memory above this. */
const MAX_PIXELS = 50_000_000;

/** Opens an image the way the browser shows it, so with the rotation that its metadata asks for. */
export async function openImage(file: Blob): Promise<ImageBitmap> {
  const image = await createImageBitmap(file).catch(() => {
    throw new FileError("This image cannot be opened. Choose a JPEG, PNG or WebP. Convert a HEIC photo to JPEG first.");
  });
  if (image.width * image.height > MAX_PIXELS) {
    image.close();
    throw new FileError("This image has more than 50 million pixels, which is too many for a browser. Make it smaller first.");
  }
  return image;
}

export function drawOn(canvas: HTMLCanvasElement, image: CanvasImageSource, width: number, height: number) {
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new FileError("This browser cannot draw the image. Close other tabs, then try again.");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, width, height);
  return context;
}

export function pixelsOf(image: ImageBitmap, width = image.width, height = image.height): ImageData {
  return drawOn(document.createElement("canvas"), image, width, height).getImageData(0, 0, width, height);
}

/** The size that fits within a number of pixels on the longest side. */
export function fitWithin(width: number, height: number, longest: number) {
  const scale = Math.min(1, longest / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new FileError("This browser could not save the image. Try a smaller one."))), type, quality),
  );
