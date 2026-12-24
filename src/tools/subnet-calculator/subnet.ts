import { bitsOf, kindOf, lastOf, maskOf, ONE, parseBlock, parsePrefix, showBlock, showCount, sizeOf, toAddress } from "@/lib/ip-math";
import { InputError, type TextResult } from "@/lib/text-tool";

/** More would only slow the page down. */
const MAX_PARTS = 1_024;

export function calculateSubnet(text: string, { extra = "" } = {}): TextResult {
  if (!text.trim()) return {};
  const block = parseBlock(text);
  if (!block) throw new InputError("Write a network like 192.168.1.0/24, 10.0.0.5 255.255.255.0 or 2001:db8::/48.");
  const { version, start, prefix, address } = block;
  const [size, last] = [sizeOf(version, prefix), lastOf(block)];
  const show = (value: bigint) => toAddress(version, value);
  const free = bitsOf(version) - prefix;
  // A /31 joins two routers and a /32 is one device, so nothing is set aside. IPv6 has no broadcast.
  const hasEdges = version === 4 && free >= 2;
  const isInside = address !== start;

  const rows = [
    { label: "Network", value: showBlock(block) },
    ...(isInside ? [{ label: "Your address", value: show(address) }] : []),
    { label: "First usable", value: show(hasEdges ? start + ONE : start) },
    { label: "Last usable", value: show(hasEdges ? last - ONE : last) },
    ...(hasEdges ? [{ label: "Broadcast", value: show(last) }] : []),
    { label: "Usable addresses", value: showCount(hasEdges ? size - ONE - ONE : size) },
    ...(version === 4
      ? [{ label: "Subnet mask", value: show(maskOf(4, prefix)) }, { label: "Wildcard mask", value: show(size - ONE) }]
      : [{ label: "Networks of /64 inside", value: prefix <= 64 ? showCount(ONE << BigInt(64 - prefix)) : "none, it is smaller" }]),
    { label: "Used for", value: kindOf(block) },
  ];
  return { rows, ...(extra.trim() && split()) };

  function split(): Pick<TextResult, "lists" | "data"> {
    const smaller = parsePrefix(extra, version);
    if (smaller === null || smaller <= prefix) throw new InputError(`To split a /${prefix}, enter a size between /${prefix + 1} and /${bitsOf(version)}.`);
    const count = ONE << BigInt(smaller - prefix);
    const shown = count > BigInt(MAX_PARTS) ? MAX_PARTS : Number(count);
    const parts = Array.from({ length: shown }, (_, index) => {
      const part = { version, start: start + sizeOf(version, smaller) * BigInt(index), prefix: smaller };
      return { value: showBlock(part), note: `${show(part.start)} to ${show(lastOf(part))}` };
    });
    return {
      lists: [{ title: `${showCount(count)} networks of /${smaller}${count > BigInt(shown) ? `, the first ${shown.toLocaleString("en-US")}` : ""}`, what: "network", items: parts }],
      data: { network: showBlock(block!), networks: parts.map(({ value }) => value) },
    };
  }
}
