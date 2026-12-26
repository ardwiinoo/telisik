import { askService } from "@/server/service";
import { PROFILES } from "./profiles";

/**
 * Asks TikTok's oEmbed API whether it lets others show this profile. False for accounts that are private,
 * underage or removed as well as for names nobody has, so it never means that there is no account.
 * The name in the answer is not passed on.
 */
export async function canEmbed(username: string, fetcher?: typeof fetch): Promise<boolean> {
  const url = `https://www.tiktok.com/oembed?url=${encodeURIComponent(PROFILES.tiktok.page(username))}`;
  const { status, body } = await askService(url, { service: "TikTok", expect: [400, 404], timeoutMs: 10_000, maxBytes: 100_000 }, fetcher);
  return status === 200 && typeof body === "object" && body !== null && "embed_type" in body && body.embed_type === "profile";
}
