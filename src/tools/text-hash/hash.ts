import { toBytes, toHex } from "@/lib/bytes";
import type { TextResult } from "@/lib/text-tool";
import { md5 } from "./md5";

const SHA = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"];

export async function hashText(text: string): Promise<TextResult> {
  const bytes = toBytes(text);
  const sha = await Promise.all(SHA.map(async (label) => ({ label, value: toHex(new Uint8Array(await crypto.subtle.digest(label, bytes))) })));
  return { values: [{ label: "MD5", value: toHex(md5(bytes)) }, ...sha] };
}
