const at = (address: string) => (username: string) => address.replace("{account}", username);

/** Usernames hold no character that means something in an address, see `parseUsername`. */
export const PROFILES = {
  tiktok: { name: "TikTok", page: at("https://www.tiktok.com/@{account}") },
  instagram: { name: "Instagram", page: at("https://www.instagram.com/{account}/") },
  facebook: { name: "Facebook", page: at("https://www.facebook.com/{account}") },
};

/** The frame that TikTok's own embed.js makes. Loading it directly keeps that script out of our page. */
export const tiktokFrame = (username: string) => `https://www.tiktok.com/embed/@${username}?lang=en-US&embedFrom=oembed`;

export const TIKTOK_ORIGIN = "https://www.tiktok.com";
const MAX_HEIGHT = 1_200;

/** The height that TikTok's frame reports once it shows something. Null for all its other messages. */
export function readHeight(data: unknown): number | null {
  if (typeof data !== "string" || data.length > 1_000 || !data.startsWith("{")) return null;
  try {
    const { height } = JSON.parse(data) as { height?: unknown };
    // It first reports a height of 1, before there is anything to see.
    return typeof height === "number" && height > 50 ? Math.min(Math.ceil(height), MAX_HEIGHT) : null;
  } catch {
    return null;
  }
}
