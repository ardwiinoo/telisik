import { FileError } from "./file-error";

// Reads ZIP archives, which Office files and Android apps are too (PKWARE APPNOTE).

const END = 0x06054b50;
const ENTRY = 0x02014b50;
const LOCAL = 0x04034b50;
/** The end record is 22 bytes, followed by a comment of at most 65,535. */
const MAX_TAIL = 22 + 65_535;
const MAX_ENTRIES = 20_000;
/** A few kilobytes can unpack to gigabytes, so each part has a limit. */
export const MAX_PART_BYTES = 20 * 1024 * 1024;

export type ZipEntry = { name: string; size: number; isEncrypted: boolean; read: () => Promise<Uint8Array> };

const damaged = () => new FileError("This file is damaged or incomplete. Try to get it again.");

/** Lists the parts of an archive without unpacking them. Null when the file is no archive. */
export function readZip(bytes: Uint8Array): Map<string, ZipEntry> | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 22 || view.getUint32(0, true) !== LOCAL) return null;
  let end = bytes.length - 22;
  while (end >= 0 && end >= bytes.length - MAX_TAIL && view.getUint32(end, true) !== END) end--;
  if (end < 0 || view.getUint32(end, true) !== END) throw damaged();

  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const entries = new Map<string, ZipEntry>();
  try {
    for (let i = 0; i < Math.min(count, MAX_ENTRIES); i++) {
      if (view.getUint32(at, true) !== ENTRY) throw damaged();
      const [nameLength, extraLength, commentLength] = [28, 30, 32].map((offset) => view.getUint16(at + offset, true));
      const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
      const method = view.getUint16(at + 10, true);
      const packed = view.getUint32(at + 20, true);
      const size = view.getUint32(at + 24, true);
      const start = view.getUint32(at + 42, true);
      const isEncrypted = (view.getUint16(at + 8, true) & 1) === 1;
      entries.set(name, { name, size, isEncrypted, read: () => unpack(bytes, view, { start, packed, method, isEncrypted }) });
      at += 46 + nameLength + extraLength + commentLength;
    }
  } catch {
    throw damaged();
  }
  return entries;
}

type Place = { start: number; packed: number; method: number; isEncrypted: boolean };
async function unpack(bytes: Uint8Array, view: DataView, { start, packed, method, isEncrypted }: Place): Promise<Uint8Array> {
  if (isEncrypted) throw new FileError("This file is protected with a password, so it cannot be read.");
  if (start + 30 > bytes.length || view.getUint32(start, true) !== LOCAL) throw damaged();
  const from = start + 30 + view.getUint16(start + 26, true) + view.getUint16(start + 28, true);
  const data = bytes.subarray(from, from + packed);
  if (data.length !== packed) throw damaged();
  if (method === 0) {
    if (data.length > MAX_PART_BYTES) throw tooLarge();
    return data;
  }
  if (method !== 8) throw new FileError("This file is packed in a way that cannot be read here.");
  return inflate(data);
}

const tooLarge = () => new FileError("A part of this file is too large to read here.");

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const reader = new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read().catch(() => {
      throw damaged();
    });
    if (done) break;
    size += value.length;
    if (size > MAX_PART_BYTES) {
      void reader.cancel().catch(() => {});
      throw tooLarge();
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    all.set(chunk, at);
    at += chunk.length;
  }
  return all;
}
