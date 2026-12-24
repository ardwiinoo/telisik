import { parseIp } from "./ip";

// Addresses as numbers. IPv6 needs BigInt, so IPv4 uses it too.
export type Version = 4 | 6;
export type Block = { version: Version; /** First address. */ start: bigint; prefix: number };

const ZERO = BigInt(0);
export const ONE = BigInt(1);
const BYTE = BigInt(255);
const GROUP = BigInt(0xffff);
export const bitsOf = (version: Version) => (version === 4 ? 32 : 128);
/** Number of addresses in a block. */
export const sizeOf = (version: Version, prefix: number) => ONE << BigInt(bitsOf(version) - prefix);
export const maskOf = (version: Version, prefix: number) => (ONE << BigInt(bitsOf(version))) - sizeOf(version, prefix);

export function toNumber(text: string): { version: Version; value: bigint } | null {
  const ip = parseIp(text);
  if (!ip) return null;
  if (!ip.includes(":")) return { version: 4, value: ip.split(".").reduce((sum, part) => (sum << BigInt(8)) + BigInt(part), ZERO) };
  return { version: 6, value: groupsOf(ip).reduce((sum, group) => (sum << BigInt(16)) + BigInt(`0x${group}`), ZERO) };
}

/** The eight parts of an IPv6 address, with the ones that "::" leaves out. */
export function groupsOf(ip: string): string[] {
  const [start, end] = ip.split("::").map((half) => half.split(":").filter(Boolean));
  return end ? [...start, ...Array<string>(8 - start.length - end.length).fill("0"), ...end] : start;
}

export function toAddress(version: Version, value: bigint): string {
  if (version === 4) return [24, 16, 8, 0].map((shift) => String((value >> BigInt(shift)) & BYTE)).join(".");
  const groups = Array.from({ length: 8 }, (_, index) => ((value >> BigInt(112 - 16 * index)) & GROUP).toString(16));
  return parseIp(groups.join(":"))!;
}

/** Reads 10.0.0.0/8, "10.0.0.0 255.0.0.0" or one address. The address may lie anywhere in the block. */
export function parseBlock(text: string): (Block & { address: bigint }) | null {
  const [address, size, ...rest] = text.trim().split(/\s*\/\s*|\s+/);
  const ip = toNumber(address);
  if (!ip || rest.length > 0) return null;
  const prefix = size === undefined ? bitsOf(ip.version) : parsePrefix(size, ip.version);
  if (prefix === null) return null;
  return { version: ip.version, address: ip.value, start: ip.value & maskOf(ip.version, prefix), prefix };
}

export function parsePrefix(text: string, version: Version): number | null {
  const digits = text.trim().replace(/^\//, "");
  if (/^\d{1,3}$/.test(digits)) return Number(digits) <= bitsOf(version) ? Number(digits) : null;
  const mask = toNumber(digits);
  if (version !== 4 || mask?.version !== 4) return null;
  // Also 0.0.0.255, the way routers write it.
  for (let prefix = 0; prefix <= 32; prefix++) if (mask.value === maskOf(4, prefix) || mask.value === sizeOf(4, prefix) - ONE) return prefix;
  return null;
}

export const showBlock = ({ version, start, prefix }: Block) => `${toAddress(version, start)}/${prefix}`;
export const lastOf = ({ version, start, prefix }: Block) => start + sizeOf(version, prefix) - ONE;

/** The fewest blocks that hold exactly the addresses from start to end. */
export function blocksOf(version: Version, start: bigint, end: bigint): Block[] {
  const blocks: Block[] = [];
  for (let next = start; next <= end; ) {
    let prefix = bitsOf(version);
    // Grow while the block still starts here and does not pass the end.
    while (prefix > 0 && (next & (sizeOf(version, prefix - 1) - ONE)) === ZERO && next + sizeOf(version, prefix - 1) - ONE <= end) prefix--;
    blocks.push({ version, start: next, prefix });
    next += sizeOf(version, prefix);
  }
  return blocks;
}

const SPECIAL: [block: string, what: string][] = [
  ["10.0.0.0/8", "Private network"], ["172.16.0.0/12", "Private network"], ["192.168.0.0/16", "Private network"],
  ["100.64.0.0/10", "Shared by customers of a provider (CGNAT)"], ["127.0.0.0/8", "This device (loopback)"], ["169.254.0.0/16", "Link-local, given when no router answers"],
  ["192.0.2.0/24", "Examples in documentation"], ["198.51.100.0/24", "Examples in documentation"], ["203.0.113.0/24", "Examples in documentation"],
  ["198.18.0.0/15", "Speed tests between networks"], ["224.0.0.0/4", "Multicast"], ["240.0.0.0/4", "Reserved"], ["0.0.0.0/8", "This network"],
  ["::1/128", "This device (loopback)"], ["fe80::/10", "Link-local"], ["fc00::/7", "Private network (ULA)"], ["2001:db8::/32", "Examples in documentation"], ["3fff::/20", "Examples in documentation"],
  ["ff00::/8", "Multicast"], ["2002::/16", "6to4, no longer in use"], ["2001::/32", "Teredo"], ["64:ff9b::/96", "NAT64"], ["::ffff:0:0/96", "IPv4 written as IPv6"], ["2000::/3", "Public internet"],
];
/** What a block is reserved for. */
export function kindOf(block: Block): string {
  const found = SPECIAL.find(([text]) => {
    const special = parseBlock(text)!;
    return special.version === block.version && block.start >= special.start && lastOf(block) <= lastOf(special);
  });
  if (found) return found[1];
  const mixed = SPECIAL.some(([text]) => {
    const special = parseBlock(text)!;
    return special.version === block.version && special.start >= block.start && lastOf(special) <= lastOf(block);
  });
  return mixed ? "Partly reserved" : block.version === 4 ? "Public internet" : "Not in use";
}

/** Large numbers are easier to read as a power of two. */
export const showCount = (count: bigint) => (count < BigInt(1e15) ? Number(count).toLocaleString("en-US") : `2^${count.toString(2).length - 1}`);
