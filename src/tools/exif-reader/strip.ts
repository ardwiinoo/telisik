export type PhotoFormat = "jpeg" | "png" | "webp" | "heic";

/** Thrown when a file cannot be followed to its end, so a clean copy could still hold metadata. */
export class DamagedPhotoError extends Error {}

const ascii = (bytes: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...bytes.subarray(start, start + length));
const view = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

const PNG_SIGNATURE = "\x89PNG\r\n\x1a\n";
const HEIC_BRANDS = ["heic", "heix", "heim", "heis", "hevc", "hevx", "mif1", "msf1"];

export function detectFormat(bytes: Uint8Array): PhotoFormat | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (ascii(bytes, 0, 8) === PNG_SIGNATURE) return "png";
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") return "webp";
  if (ascii(bytes, 4, 4) === "ftyp" && HEIC_BRANDS.includes(ascii(bytes, 8, 4))) return "heic";
  return null;
}

/** Copies a photo without its metadata. Image data is copied byte for byte. */
export function stripMetadata(bytes: Uint8Array, format: "jpeg" | "png" | "webp"): Uint8Array<ArrayBuffer> {
  try {
    return { jpeg: stripJpeg, png: stripPng, webp: stripWebp }[format](bytes);
  } catch (error) {
    // Reading past the end throws a RangeError, which also means the file is cut off.
    if (error instanceof RangeError) throw new DamagedPhotoError();
    throw error;
  }
}

function concat(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const output = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

function slice(bytes: Uint8Array, start: number, end: number): Uint8Array {
  if (end > bytes.length || end < start) throw new DamagedPhotoError();
  return bytes.subarray(start, end);
}

// --- Orientation ------------------------------------------------------------

const ORIENTATION_TAG = 0x0112;

/** Reads the orientation (1 to 8) from a TIFF block. Unreadable blocks count as default. */
function readOrientation(tiff: Uint8Array): number {
  try {
    const data = view(tiff);
    const little = ascii(tiff, 0, 2) === "II";
    const ifd = data.getUint32(4, little);
    for (let i = 0; i < data.getUint16(ifd, little); i++) {
      const entry = ifd + 2 + i * 12;
      if (data.getUint16(entry, little) !== ORIENTATION_TAG) continue;
      const value = data.getUint16(entry + 8, little);
      return value >= 1 && value <= 8 ? value : 1;
    }
  } catch {
    // Falls through to the default.
  }
  return 1;
}

/** A TIFF block holding the orientation and nothing else. */
function orientationTiff(orientation: number): Uint8Array {
  const tiff = new Uint8Array(26);
  const data = view(tiff);
  tiff.set([0x49, 0x49, 0x2a, 0]);
  data.setUint32(4, 8, true);
  data.setUint16(8, 1, true);
  data.setUint16(10, ORIENTATION_TAG, true);
  data.setUint16(12, 3, true);
  data.setUint32(14, 1, true);
  data.setUint16(18, orientation, true);
  return tiff;
}

const EXIF_PREFIX = "Exif\0\0";
const withoutPrefix = (exif: Uint8Array) =>
  ascii(exif, 0, 6) === EXIF_PREFIX ? exif.subarray(6) : exif;

// --- JPEG -------------------------------------------------------------------

function stripJpeg(bytes: Uint8Array) {
  const head: Uint8Array[] = [slice(bytes, 0, 2)];
  const body: Uint8Array[] = [];
  let orientation = 1;
  let hasImage = false;
  let position = 2;

  for (;;) {
    if (bytes[position] !== 0xff) throw new DamagedPhotoError();
    while (bytes[position + 1] === 0xff) position++; // Fill bytes.
    const marker = bytes[position + 1];
    if (marker === undefined) throw new DamagedPhotoError();

    if (marker === 0xd9) {
      if (!hasImage) throw new DamagedPhotoError();
      body.push(slice(bytes, position, position + 2));
      break; // Anything after the end marker, such as a second photo, is dropped.
    }
    const end = position + 2 + view(bytes).getUint16(position + 2);
    const segment = slice(bytes, position, end);
    const name = ascii(segment, 4, 12);

    if (marker === 0xe0 && name.startsWith("JFIF\0")) {
      // Shortened to its fixed part, because it can carry a thumbnail.
      const jfif = slice(segment, 0, 18).slice();
      jfif.set([0, 16], 2);
      jfif.set([0, 0], 16);
      head.push(jfif);
    } else if (marker >= 0xe0 && marker <= 0xef) {
      if (marker === 0xe1 && name.startsWith(EXIF_PREFIX)) orientation = readOrientation(segment.subarray(10));
      const isColour =
        (marker === 0xe2 && name.startsWith("ICC_PROFILE\0")) || (marker === 0xee && name.startsWith("Adobe"));
      if (isColour) body.push(segment);
    } else if (marker !== 0xfe) {
      body.push(segment);
    }
    position = end;

    if (marker === 0xda) {
      hasImage = true;
      // Compressed data runs until a marker that is not a stuffed zero or a restart.
      while (
        position < bytes.length &&
        !(bytes[position] === 0xff && bytes[position + 1] !== 0 && !(bytes[position + 1] >= 0xd0 && bytes[position + 1] <= 0xd7))
      )
        position++;
      body.push(slice(bytes, end, position));
    }
  }

  if (orientation !== 1) {
    const tiff = orientationTiff(orientation);
    const exif = new Uint8Array(10 + tiff.length);
    exif.set([0xff, 0xe1, 0, exif.length - 2, ...Array.from(EXIF_PREFIX, (c) => c.charCodeAt(0))]);
    exif.set(tiff, 10);
    head.push(exif);
  }
  return concat([...head, ...body]);
}

// --- PNG --------------------------------------------------------------------

const PNG_KEEP = new Set([
  "IHDR", "PLTE", "IDAT", "IEND", "tRNS", "cHRM", "gAMA", "iCCP", "sBIT", "sRGB", "cICP", "mDCV", "cLLI",
  "bKGD", "hIST", "pHYs", "sPLT", "acTL", "fcTL", "fdAT",
]);

function stripPng(bytes: Uint8Array) {
  const parts: Uint8Array[] = [slice(bytes, 0, 8)];
  let orientation = 1;
  let position = 8;
  for (;;) {
    const length = view(bytes).getUint32(position);
    const type = ascii(bytes, position + 4, 4);
    const chunk = slice(bytes, position, position + 12 + length);
    if (type === "eXIf") orientation = readOrientation(withoutPrefix(chunk.subarray(8, 8 + length)));
    if (PNG_KEEP.has(type)) parts.push(chunk);
    position += chunk.length;
    if (type === "IEND") break;
  }
  if (orientation !== 1) parts.splice(2, 0, pngChunk("eXIf", orientationTiff(orientation)));
  return concat(parts);
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  view(chunk).setUint32(0, data.length);
  chunk.set(Array.from(type, (c) => c.charCodeAt(0)), 4);
  chunk.set(data, 8);
  view(chunk).setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));
  return chunk;
}

function crc32(bytes: Uint8Array): number {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
}

// --- WebP -------------------------------------------------------------------

const WEBP_KEEP = new Set(["VP8 ", "VP8L", "VP8X", "ALPH", "ANIM", "ANMF", "ICCP"]);
const EXIF_FLAG = 0x08;
const XMP_FLAG = 0x04;

function stripWebp(bytes: Uint8Array) {
  const end = 8 + view(bytes).getUint32(4, true);
  const container = slice(bytes, 0, end);
  const parts: Uint8Array[] = [container.slice(0, 12)];
  let extended: Uint8Array | null = null;
  let orientation = 1;
  let hasImage = false;

  for (let position = 12; position < end; ) {
    const type = ascii(container, position, 4);
    const length = view(container).getUint32(position + 4, true);
    const data = slice(container, position + 8, position + 8 + length);
    const chunk = container.subarray(position, position + 8 + length + (length % 2)).slice();
    if (type === "EXIF") orientation = readOrientation(withoutPrefix(data));
    if (type === "VP8 " || type === "VP8L" || type === "ANMF") hasImage = true;
    if (type === "VP8X") {
      chunk[8] &= ~(EXIF_FLAG | XMP_FLAG);
      extended = chunk;
    }
    if (WEBP_KEEP.has(type)) parts.push(chunk);
    position += 8 + length + (length % 2);
  }
  if (!hasImage) throw new DamagedPhotoError();

  // Without the extended header an orientation is ignored, so there is none to keep.
  if (orientation !== 1 && extended) {
    extended[8] |= EXIF_FLAG;
    const tiff = orientationTiff(orientation);
    const chunk = new Uint8Array(8 + tiff.length);
    chunk.set(Array.from("EXIF", (c) => c.charCodeAt(0)));
    view(chunk).setUint32(4, tiff.length, true);
    chunk.set(tiff, 8);
    parts.push(chunk);
  }
  const output = concat(parts);
  view(output).setUint32(4, output.length - 8, true);
  return output;
}
