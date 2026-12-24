import { parseJson, writeJson, type JsonNode } from "@/lib/json";
import { InputError, type TextResult } from "@/lib/text-tool";

export const SEPARATORS = { comma: ",", semicolon: ";", tab: "\t" };
const MAX_COLUMNS = 1_000;

/** Nested objects become columns such as `address.city`. Lists stay together as JSON. */
function addCells(node: JsonNode, name: string, row: Map<string, string>) {
  if (node.kind === "object" && node.entries.length > 0) {
    for (const { key, node: item } of node.entries) addCells(item, name ? `${name}.${key}` : key, row);
    return;
  }
  const isEmpty = node.kind === "scalar" && node.value === null;
  row.set(name || "value", isEmpty ? "" : node.kind === "scalar" && typeof node.value === "string" ? node.value : writeJson(node));
}

export function jsonToCsv(text: string, separator: keyof typeof SEPARATORS): TextResult {
  const root = parseJson(text);
  const items = root.kind === "array" ? root.items : [root];
  if (items.length === 0) throw new InputError("This list is empty, so there is nothing to put in a table.");
  const rows = items.map((item) => {
    const row = new Map<string, string>();
    addCells(item, "", row);
    return row;
  });
  const columns = [...new Set(rows.flatMap((row) => [...row.keys()]))];
  if (columns.length > MAX_COLUMNS) throw new InputError(`This would give ${columns.length.toLocaleString("en-US")} columns. The limit is ${MAX_COLUMNS.toLocaleString("en-US")}. Give the tool only the list you need.`);

  const mark = SEPARATORS[separator];
  const quote = (cell: string) => (cell.includes(mark) || /["\r\n]|^\s|\s$/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell);
  const table = [columns, ...rows.map((row) => columns.map((column) => row.get(column) ?? ""))];
  // Spreadsheets run such cells. A negative number is harmless.
  const isRisky = table.some((cells) => cells.some((cell) => /^[=+@\t\r]|^-(?![\d.])/.test(cell)));
  return {
    notice: isRisky ? { title: "Some cells start like a formula", text: "Excel and other spreadsheets may run cells that start with =, +, - or @. Do not open this file there if you do not trust the data." } : undefined,
    rows: [{ label: "Size", value: `${items.length.toLocaleString("en-US")} × ${columns.length.toLocaleString("en-US")} (rows × columns)` }],
    values: [{ label: "CSV", value: table.map((cells) => cells.map(quote).join(mark)).join("\r\n") }],
  };
}
