import { parseAllDocuments, stringify, type Document } from "yaml";
import { parseJson, writeJson } from "@/lib/json";
import { InputError, type TextResult } from "@/lib/text-tool";

function readDocuments(text: string): Document[] {
  const documents = parseAllDocuments(text, { intAsBigInt: true, prettyErrors: true }) as Document[];
  if (documents.length === 0) throw new InputError("This YAML has no content.");
  const error = documents.flatMap((document) => document.errors)[0];
  if (error) {
    const place = error.linePos?.[0];
    const reason = error.message.split(/ at line \d+|\n/, 1)[0].replace(/\.$/, "");
    throw new InputError(`Mistake${place ? ` at line ${place.line}, column ${place.col}` : ""}: ${reason}.`);
  }
  return documents;
}

/** Plain data. Maps keep the order of keys that look like numbers. */
function toData(document: Document): unknown {
  try {
    return document.toJS({ mapAsMap: true });
  } catch (error) {
    if (error instanceof ReferenceError) throw new InputError("This YAML repeats itself through aliases so often that the result would be enormous, so it is refused.");
    throw error;
  }
}

function toJson(value: unknown, lost: Set<string>): string {
  if (value instanceof Map) return `{${Array.from(value, ([key, item]) => `${JSON.stringify(typeof key === "string" ? key : typeof key === "object" && key !== null ? toJson(key, lost) : String(key))}:${toJson(item, lost)}`).join(",")}}`;
  if (value instanceof Set) return toJson([...value], lost);
  if (Array.isArray(value)) return `[${value.map((item) => toJson(item, lost)).join(",")}]`;
  if (typeof value === "bigint") return String(value);
  if (typeof value === "number" && !Number.isFinite(value)) {
    lost.add(String(value));
    return "null";
  }
  return JSON.stringify(value) ?? "null";
}

export function yamlToJson(text: string): TextResult {
  const data = readDocuments(text).map(toData);
  const lost = new Set<string>();
  const json = toJson(data.length === 1 ? data[0] : data, lost);
  const notes = [data.length > 1 && `The ${data.length} documents became one list.`, lost.size > 0 && `JSON has no ${[...lost].join(" or ")}, so null is used instead.`].filter(Boolean);
  return {
    notice: notes.length > 0 ? { title: "Not everything has the same form in JSON", text: notes.join(" ") } : undefined,
    values: [{ label: "JSON", value: writeJson(parseJson(json), "  ") }],
  };
}

export function jsonToYaml(text: string): TextResult {
  parseJson(text);
  // Every JSON text is also YAML, and this reader keeps long numbers.
  const [document] = readDocuments(text);
  return { values: [{ label: "YAML", value: stringify(toData(document), { lineWidth: 0 }) }] };
}

export function tidyYaml(text: string): TextResult {
  const documents = readDocuments(text);
  // Finds alias bombs, which would do no harm here but do in other programs.
  documents.forEach(toData);
  return { values: [{ label: "Tidied", value: documents.map((document) => document.toString({ lineWidth: 0 })).join(documents.length > 1 && !documents[1].directives?.docStart ? "---\n" : "") }] };
}
