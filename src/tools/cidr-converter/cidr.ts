import { blocksOf, lastOf, parseBlock, showBlock, showCount, sizeOf, toAddress, toNumber } from "@/lib/ip-math";
import { InputError, type TextResult } from "@/lib/text-tool";

const MAX_LINES = 2_000;

/** Turns blocks into ranges and ranges into blocks, one per line. */
export function convertRanges(text: string): TextResult {
  const lines = text.split(/[\n,;]+/).map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) return {};
  if (lines.length > MAX_LINES) throw new InputError(`These are too many lines. The limit is ${MAX_LINES.toLocaleString("en-US")}, so convert them in parts.`);

  const converted = lines.map((line) => {
    const range = /^(\S+?)\s*(?:-|–|\bto\b|\s)\s*(\S+)$/i.exec(line);
    const [from, to] = [range && toNumber(range[1]), range && toNumber(range[2])];
    const isMask = from?.version === 4 && to?.version === 4 && !/-|–|\bto\b/i.test(line);
    if (from && to && !isMask) {
      if (from.version !== to.version) throw new InputError(`"${line}" mixes IPv4 and IPv6.`);
      if (from.value > to.value) throw new InputError(`"${line}" ends before it starts. Swap the two addresses.`);
      const blocks = blocksOf(from.version, from.value, to.value);
      return { results: blocks.map(showBlock), items: blocks.map((block) => ({ value: showBlock(block), note: count(sizeOf(block.version, block.prefix)) })) };
    }
    const block = parseBlock(line);
    if (!block) throw new InputError(`"${line.slice(0, 80)}" is neither a block such as 10.0.0.0/8 nor a range such as 10.0.0.1 - 10.0.0.6.`);
    const value = `${toAddress(block.version, block.start)} - ${toAddress(block.version, lastOf(block))}`;
    return { results: [value], items: [{ value, note: `${showBlock(block)}, ${count(sizeOf(block.version, block.prefix))}` }] };
  });
  const results = converted.flatMap(({ results }) => results);
  return {
    values: [{ label: "Converted", value: results.join("\n") }],
    lists: [{ title: "In detail", what: "result", items: converted.flatMap(({ items }) => items) }],
    data: results,
  };
}

const count = (size: bigint) => `${showCount(size)} ${size === BigInt(1) ? "address" : "addresses"}`;
