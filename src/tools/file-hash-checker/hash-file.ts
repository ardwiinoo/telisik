import { ToolError } from "@/lib/tool-error";

/** The browser can only hash a file that fits in memory. */
export const MAX_FILE_BYTES = 256 * 1024 * 1024;

export async function hashFile(file: Blob): Promise<string> {
  if (file.size > MAX_FILE_BYTES)
    throw new ToolError(0, "too_large", "This file is larger than 256 MB. Calculate its SHA-256 on your computer and paste it below.");
  let bytes: ArrayBuffer;
  try {
    bytes = await file.arrayBuffer();
  } catch {
    throw new ToolError(0, "unreadable", "The file could not be read. Try choosing it again.");
  }
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
