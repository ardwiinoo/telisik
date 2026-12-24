import { toHex } from "@/lib/bytes";
import { md5 } from "@/tools/text-hash/md5";

export type Checksum = { label: string; value: string };
const SHA = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"];
/** Number of hexadecimal digits of each hash. */
const LENGTHS: Record<number, string> = { 32: "MD5", 40: "SHA-1", 64: "SHA-256", 96: "SHA-384", 128: "SHA-512" };

export async function checksumsOf(bytes: Uint8Array<ArrayBuffer>): Promise<Checksum[]> {
  const digests = SHA.map(async (label) => ({ label, value: toHex(new Uint8Array(await crypto.subtle.digest(label, bytes))) }));
  return [{ label: "MD5", value: toHex(md5(bytes)) }, ...(await Promise.all(digests))];
}

/** Finds the hash in what people paste, such as "sha256:AB12..." or a line with the name of the file. */
export function readExpected(text: string): Checksum | null {
  const hash = /(?<![0-9a-f])(?:[0-9a-f]{128}|[0-9a-f]{96}|[0-9a-f]{64}|[0-9a-f]{40}|[0-9a-f]{32})(?![0-9a-f])/i.exec(text)?.[0].toLowerCase();
  return hash ? { label: LENGTHS[hash.length], value: hash } : null;
}

export type Comparison = { tone: "danger" | "accent"; title: string; text: string };
/** Null while there is nothing to compare. */
export function compare(checksums: Checksum[], expected: string): Comparison | "invalid" | null {
  if (!expected.trim()) return null;
  const wanted = readExpected(expected);
  if (!wanted) return "invalid";
  return checksums.some(({ value }) => value === wanted.value)
    ? { tone: "accent", title: `The ${wanted.label} matches`, text: "This is exactly the file that the value belongs to. That says nothing about whether the source is honest." }
    : { tone: "danger", title: `The ${wanted.label} does not match`, text: "This is another file, another version, or a damaged or changed copy. Download it again from the official site, and do not open this one." };
}
