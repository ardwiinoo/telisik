import { groupsOf, kindOf, parseBlock, toAddress, toNumber } from "@/lib/ip-math";
import { InputError, type TextResult } from "@/lib/text-tool";

const LOW = BigInt(0xffffffff);
const at = (shift: number, value: bigint) => toAddress(4, (value >> BigInt(shift)) & LOW);

/** IPv6 forms that carry an IPv4 address. */
const CARRIERS: { block: string; name: string; read: (value: bigint) => string }[] = [
  { block: "::ffff:0:0/96", name: "Mapped", read: (value) => at(0, value) },
  { block: "64:ff9b::/96", name: "NAT64", read: (value) => at(0, value) },
  { block: "2002::/16", name: "6to4", read: (value) => at(80, value) },
  // Teredo stores the address with every bit turned around.
  { block: "2001::/32", name: "Teredo", read: (value) => at(0, value ^ LOW) },
];

export function convertAddress(text: string): TextResult {
  if (!text.trim()) return {};
  const ip = toNumber(text);
  if (!ip) throw new InputError("Enter one address, such as 1.2.3.4 or ::ffff:102:304.");
  return ip.version === 4 ? fromV4(ip.value) : fromV6(ip.value);
}

function fromV4(value: bigint): TextResult {
  const v4 = toAddress(4, value);
  const hex = value.toString(16).padStart(8, "0");
  const [high, low] = [hex.slice(0, 4), hex.slice(4)];
  const short = `${parseInt(high, 16).toString(16)}:${parseInt(low, 16).toString(16)}`;
  return {
    rows: [
      { label: "Mapped", value: `::ffff:${v4}` },
      { label: "Mapped, in hex", value: `::ffff:${short}` },
      { label: "Mapped, in full", value: `0000:0000:0000:0000:0000:ffff:${high}:${low}` },
      { label: "NAT64", value: toAddress(6, toNumber("64:ff9b::")!.value + value) },
      { label: "6to4 network", value: `2002:${short}::/48` },
      { label: "As one number", value: value.toString() },
      { label: "Hexadecimal", value: `0x${hex}` },
      { label: "Used for", value: kindOf(parseBlock(v4)!) },
    ],
  };
}

function fromV6(value: bigint): TextResult {
  const v6 = toAddress(6, value);
  const address = parseBlock(v6)!;
  const carrier = CARRIERS.find(({ block }) => {
    const { start, prefix } = parseBlock(block)!;
    return value >> BigInt(128 - prefix) === start >> BigInt(128 - prefix);
  });
  return {
    notice: carrier
      ? { title: `Holds the IPv4 address ${carrier.read(value)}`, text: `This is the ${carrier.name} form.` }
      : { tone: "neutral", title: "No IPv4 address inside", text: "This is a native IPv6 address. It cannot be turned into IPv4." },
    rows: [
      ...(carrier ? [{ label: "IPv4", value: carrier.read(value) }] : []),
      { label: "Short", value: v6 },
      { label: "In full", value: groupsOf(v6).map((group) => group.padStart(4, "0")).join(":") },
      { label: "Used for", value: kindOf(address) },
    ],
  };
}
