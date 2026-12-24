import { describePosition } from "@/lib/json";
import { InputError, type TextResult } from "@/lib/text-tool";

type Element = { open: string; close: string; children: Node[]; hasText: boolean };
type Node = { element: Element } | { text: string } | { other: string };

const MAX_DEPTH = 500;
const NAME = "[^\\s/>=<\"'&!?]+";
const TAG = new RegExp(`<(${NAME})((?:\\s+${NAME}\\s*=\\s*(?:"[^"<]*"|'[^'<]*'))*)\\s*(/?)>`, "y");
const END_TAG = new RegExp(`</(${NAME})\\s*>`, "y");
/** Parts that are copied as they are. */
const BLOCKS: [string, string, string][] = [["<!--", "-->", "comment"], ["<![CDATA[", "]]>", "CDATA section"], ["<?", "?>", "instruction"]];

export function parseXml(text: string): Node[] {
  const root: Element = { open: "", close: "", children: [], hasText: false };
  const stack = [{ element: root, name: "", at: 0 }];
  let elements = 0;
  let at = text.startsWith("\ufeff") ? 1 : 0;
  const fail = (message: string, position = at): never => {
    throw new InputError(`Mistake at ${describePosition(text, position)}: ${message}`);
  };

  while (at < text.length) {
    const parent = stack.at(-1)!.element;
    if (text[at] !== "<") {
      const next = text.indexOf("<", at);
      const content = text.slice(at, next < 0 ? undefined : next);
      if (content.trim()) {
        if (parent === root) fail("text outside of the first element.");
        parent.hasText = true;
      }
      parent.children.push({ text: content });
      at += content.length;
      continue;
    }
    const block = BLOCKS.find(([start]) => text.startsWith(start, at));
    if (block) {
      const end = text.indexOf(block[1], at + block[0].length);
      if (end < 0) fail(`this ${block[2]} has no end.`);
      const content = text.slice(at, end + block[1].length);
      if (block[2] === "CDATA section") parent.hasText = true;
      parent.children.push({ other: content });
      at += content.length;
      continue;
    }
    if (text.startsWith("<!DOCTYPE", at)) {
      const subset = text.indexOf("[", at);
      const close = text.indexOf(">", at);
      const end = subset >= 0 && subset < close ? text.indexOf(">", text.indexOf("]", subset)) : close;
      if (end < 0 || end < at) fail("this DOCTYPE has no end.");
      parent.children.push({ other: text.slice(at, end + 1) });
      at = end + 1;
      continue;
    }

    END_TAG.lastIndex = at;
    const endTag = END_TAG.exec(text);
    if (endTag) {
      const { name, element, at: openedAt } = stack.at(-1)!;
      if (stack.length === 1) fail(`</${endTag[1]}> closes nothing.`);
      if (name !== endTag[1]) fail(`</${endTag[1]}> was found, but <${name}> from ${describePosition(text, openedAt)} is still open.`);
      element.close = endTag[0];
      stack.pop();
      at += endTag[0].length;
      continue;
    }
    TAG.lastIndex = at;
    const tag = TAG.exec(text) ?? fail("this tag is not written correctly. Check its quotes, and write < in text as &lt;.");
    if (parent === root && ++elements > 1) fail("XML has only one outermost element, and this is a second one.");
    const element: Element = { open: tag[0], close: "", children: [], hasText: false };
    parent.children.push({ element });
    if (!tag[3]) stack.push({ element, name: tag[1], at });
    if (stack.length > MAX_DEPTH) fail(`this is nested more than ${MAX_DEPTH} levels deep, which this tool does not read.`);
    at += tag[0].length;
  }
  if (stack.length > 1) fail(`<${stack.at(-1)!.name}> is never closed.`, stack.at(-1)!.at);
  if (elements === 0) throw new InputError("This has no XML element.");
  return root.children;
}

const verbatim = (nodes: Node[]): string => nodes.map((node) => ("element" in node ? node.element.open + verbatim(node.element.children) + node.element.close : "text" in node ? node.text : node.other)).join("");

/** Only space between elements changes. An element with text in it is copied as it is. */
export function writeXml(nodes: Node[], indent: string, before = "\n"): string {
  const parts = nodes.flatMap((node) => {
    if ("text" in node) return [];
    if ("other" in node) return [node.other];
    const { open, close, children, hasText } = node.element;
    if (hasText || /\sxml:space\s*=\s*["']preserve/.test(open)) return [open + verbatim(children) + close];
    const inner = writeXml(children, indent, before + indent);
    if (!inner) return [open + close];
    return [indent ? `${open}${before}${indent}${inner}${before}${close}` : open + inner + close];
  });
  return parts.join(indent ? before : "");
}

/** The browser checks the rest, such as unknown entities. It never loads what the XML refers to. */
function askBrowser(text: string): string | null {
  const error = new DOMParser().parseFromString(text, "application/xml").querySelector("parsererror");
  return error && (/error on line \d+[^\n]*/.exec(error.textContent ?? "")?.[0] ?? "it is not well-formed XML");
}

export function formatXml(text: string, mode: "two" | "four" | "minify", check = askBrowser): TextResult {
  const nodes = parseXml(text.trim());
  const problem = check(text.trim());
  if (problem) throw new InputError(`The browser cannot read this XML: ${problem}`);
  const indent = { two: "  ", four: "    ", minify: "" }[mode];
  return { values: [{ label: mode === "minify" ? "Minified" : "Formatted", value: writeXml(nodes, indent) }] };
}
