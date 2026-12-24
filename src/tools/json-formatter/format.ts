import { parseJson, writeJson, type JsonNode } from "@/lib/json";
import type { TextResult } from "@/lib/text-tool";

const INDENTS = { two: "  ", four: "    ", tab: "\t", minify: "" };

/** Keys that occur twice in one object. Most programs silently keep only the last one. */
function repeatedKeys(node: JsonNode, found = new Set<string>()): Set<string> {
  if (node.kind === "array") node.items.forEach((item) => repeatedKeys(item, found));
  if (node.kind === "object") {
    const seen = new Set<string>();
    for (const { key, node: item } of node.entries) {
      if (seen.has(key)) found.add(key);
      seen.add(key);
      repeatedKeys(item, found);
    }
  }
  return found;
}

export function formatJson(text: string, mode: keyof typeof INDENTS): TextResult {
  const node = parseJson(text);
  const repeated = [...repeatedKeys(node)];
  return {
    notice: repeated.length > 0 ? { title: "Some keys repeat in the same object", text: `Most programs keep only the last value of: ${repeated.slice(0, 8).join(", ")}` } : undefined,
    values: [{ label: mode === "minify" ? "Minified" : "Formatted", value: writeJson(node, INDENTS[mode]) }],
  };
}
