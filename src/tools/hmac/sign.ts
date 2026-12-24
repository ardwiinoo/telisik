import { toBytes, toHex } from "@/lib/bytes";
import { InputError, type TextResult } from "@/lib/text-tool";

export async function signText(text: string, { mode, extra }: { mode: string; extra: string }): Promise<TextResult> {
  if (!extra) throw new InputError("Enter a key. An HMAC proves that the sender knows it.");
  const key = await crypto.subtle.importKey("raw", toBytes(extra), { name: "HMAC", hash: mode }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, toBytes(text)));
  return {
    values: [
      { label: "Hexadecimal", value: toHex(signature) },
      { label: "Base64", value: btoa(String.fromCharCode(...signature)) },
    ],
  };
}
