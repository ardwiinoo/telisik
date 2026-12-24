import { createHmac } from "node:crypto";
import { isIPv4, isIPv6 } from "node:net";

/** Shared key for requests that did not come through the proxy, such as in development. */
const LOCAL = "local";

/**
 * Picks the address added by Caddy. Entries further left can be written by the
 * user, so only the rightmost one is trusted.
 */
export function clientIp(headers: Headers): string {
  const last = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "";
  if (isIPv4(last)) return last;
  if (!isIPv6(last)) return LOCAL;

  // The URL parser gives one canonical, compressed spelling per address.
  const canonical = new URL(`http://[${last.split("%")[0]}]`).hostname.slice(1, -1);
  const mapped = canonical.match(/^::ffff:([0-9a-f]+):([0-9a-f]+)$/);
  if (mapped) {
    const [high, low] = [parseInt(mapped[1], 16), parseInt(mapped[2], 16)];
    return [high >> 8, high & 255, low >> 8, low & 255].join(".");
  }
  return ipv6Prefix(canonical);
}

/** One subscriber usually holds a whole /64, so the last 64 bits are dropped. */
function ipv6Prefix(address: string): string {
  const [head, tail] = address.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups =
    tail === undefined
      ? left
      : [...left, ...Array<string>(8 - left.length - right.length).fill("0"), ...right];
  return `${groups.slice(0, 4).join(":")}::/64`;
}

export function hashIp(ip: string, salt: string): string {
  return createHmac("sha256", salt).update(ip).digest("hex");
}
