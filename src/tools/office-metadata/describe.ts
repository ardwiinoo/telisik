import { FileError } from "@/lib/file-error";
import { formatBytes, formatTime, plural } from "@/lib/format";
import { decodeEntities, readAttributes } from "@/lib/html";
import { makeReport, type Report, type ReportList } from "@/lib/report";
import { readZip, type ZipEntry } from "@/lib/zip";

type Files = Map<string, ZipEntry>;
type Row = { label: string; value: string };
/** Something others may not be meant to see. */
type Hidden = { title: string; what: string; names: string[]; tag?: string };

const OLD_OFFICE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const MAX_LISTED = 100;

/** Text of the first element with this name. These parts are flat, so no real parser is needed. */
const textIn = (xml: string, name: string) => {
  const [, text] = new RegExp(`<${name}(?:\\s[^>]*)?>([^<]*)</${name}>`).exec(xml) ?? [];
  return text?.trim() ? decodeEntities(text.trim()) : null;
};
const tagsIn = (xml: string, name: string) => Array.from(xml.matchAll(new RegExp(`<${name}(?=[\\s/>])[^>]{0,2000}>`, "g")), ([tag]) => readAttributes(tag));
const unique = (names: (string | null | undefined)[]) => [...new Set(names.filter((name): name is string => Boolean(name?.trim())).map((name) => name.trim()))];
const count = (files: Files, pattern: RegExp) => [...files.keys()].filter((name) => pattern.test(name)).length;

/** Reads parts as text. Parts that are too large are skipped and counted. */
function reader(files: Files) {
  const skipped: string[] = [];
  async function read(name: string): Promise<string> {
    const entry = files.get(name);
    if (!entry) return "";
    try {
      return new TextDecoder().decode(await entry.read());
    } catch (error) {
      if (!(error instanceof FileError) || entry.isEncrypted) throw error;
      skipped.push(name);
      return "";
    }
  }
  const readAll = async (pattern: RegExp) => Promise.all([...files.keys()].filter((name) => pattern.test(name)).slice(0, 500).map(read));
  return { read, readAll, skipped };
}
type Reader = ReturnType<typeof reader>;

const asDate = (text: string | null) => text && formatTime(text);
const rowsOf = (pairs: [string, string | null | undefined][]): Row[] => pairs.flatMap(([label, value]) => (value ? [{ label, value }] : []));
function duration(minutes: number): string | null {
  if (!minutes) return null;
  return minutes < 60 ? plural(minutes, "minute") : `${plural(Math.floor(minutes / 60), "hour")}${minutes % 60 ? ` ${plural(minutes % 60, "minute")}` : ""}`;
}

type Details = { kind: string; people: string[]; rows: Row[]; hidden: Hidden[]; hasMacros: boolean };

async function readMicrosoft(files: Files, { read, readAll }: Reader): Promise<Details> {
  const [core, app, custom] = await Promise.all(["docProps/core.xml", "docProps/app.xml", "docProps/custom.xml"].map(read));
  const folder = files.has("word/document.xml") ? "word" : files.has("xl/workbook.xml") ? "xl" : files.has("ppt/presentation.xml") ? "ppt" : null;
  if (!folder) throw new FileError("This is a ZIP archive, but not a Word, Excel or PowerPoint file.");
  const creator = textIn(core, "dc:creator");
  const editor = textIn(core, "cp:lastModifiedBy");
  const hidden = folder === "word" ? await hiddenInWord(read) : folder === "xl" ? await hiddenInExcel(read, readAll) : await hiddenInPowerPoint(files, read, readAll);
  const ownFields = Array.from(custom.matchAll(/<property\s([^>]*)>\s*<vt:\w+>([^<]*)</g), ([, tag, value]) => ({ label: readAttributes(`<p ${tag}>`).get("name") ?? "Own field", value: decodeEntities(value) }));
  return {
    kind: { word: "Word document", xl: "Excel workbook", ppt: "PowerPoint presentation" }[folder],
    people: unique([creator, editor, textIn(app, "Manager")]),
    rows: [
      ...rowsOf([
        ["Author", creator],
        ["Last changed by", editor],
        ["Company", textIn(app, "Company")],
        ["Manager", textIn(app, "Manager")],
        ["Title", textIn(core, "dc:title")],
        ["Subject", textIn(core, "dc:subject")],
        ["Keywords", textIn(core, "cp:keywords")],
        ["Description", textIn(core, "dc:description")],
        ["Created", asDate(textIn(core, "dcterms:created"))],
        ["Changed", asDate(textIn(core, "dcterms:modified"))],
        ["Printed", asDate(textIn(core, "cp:lastPrinted"))],
        ["Times saved", textIn(core, "cp:revision")],
        ["Time spent editing", duration(Number(textIn(app, "TotalTime")))],
        ["Program", [textIn(app, "Application"), textIn(app, "AppVersion")].filter(Boolean).join(" ")],
        ["Template", textIn(app, "Template")],
      ]),
      ...ownFields.filter(({ value }) => value).slice(0, 50),
    ],
    hidden,
    hasMacros: count(files, /\/vbaProject\.bin$/i) > 0,
  };
}

async function hiddenInWord(read: Reader["read"]): Promise<Hidden[]> {
  const [body, comments] = await Promise.all([read("word/document.xml"), read("word/comments.xml")]);
  const changes = [...tagsIn(body, "w:ins"), ...tagsIn(body, "w:del")].filter((tag) => tag.has("w:author"));
  const notes = tagsIn(comments, "w:comment");
  const vanished = Array.from(body.matchAll(/<w:vanish\s*\/>/g)).length;
  return [
    ...(changes.length > 0 ? [{ title: plural(changes.length, "tracked change"), what: "author", names: unique(changes.map((tag) => tag.get("w:author"))), tag: "changed text" }] : []),
    ...(notes.length > 0 ? [{ title: plural(notes.length, "comment"), what: "author", names: unique(notes.map((tag) => tag.get("w:author"))), tag: "commented" }] : []),
    ...(vanished > 0 ? [{ title: "Hidden text", what: "part", names: [plural(vanished, "part")] }] : []),
  ];
}

async function hiddenInExcel(read: Reader["read"], readAll: Reader["readAll"]): Promise<Hidden[]> {
  const [workbook, comments, people] = await Promise.all([read("xl/workbook.xml"), readAll(/^xl\/comments[^/]*\.xml$|^xl\/comments\/[^/]+\.xml$/), readAll(/^xl\/persons\/[^/]+\.xml$/)]);
  const sheets = tagsIn(workbook, "sheet").filter((tag) => /hidden/i.test(tag.get("state") ?? "")).map((tag) => tag.get("name"));
  const total = comments.reduce((sum, xml) => sum + tagsIn(xml, "comment").length, 0);
  // Newer comments name their author with an id here and with a name in the list of people.
  const authors = comments.flatMap((xml) => Array.from(xml.matchAll(/<author>([^<]*)<\/author>/g), ([, name]) => decodeEntities(name))).filter((name) => !name.startsWith("tc="));
  return [
    ...(sheets.length > 0 ? [{ title: plural(sheets.length, "hidden sheet"), what: "sheet", names: unique(sheets) }] : []),
    ...(total > 0 ? [{ title: plural(total, "comment"), what: "author", names: unique([...authors, ...people.flatMap((xml) => tagsIn(xml, "person").map((tag) => tag.get("displayname")))]), tag: "commented" }] : []),
  ];
}

async function hiddenInPowerPoint(files: Files, read: Reader["read"], readAll: Reader["readAll"]): Promise<Hidden[]> {
  const names = [...files.keys()].filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name)).slice(0, 500);
  const slides = await Promise.all(names.map(read));
  const hidden = names.filter((_, index) => tagsIn(slides[index].slice(0, 5_000), "p:sld")[0]?.get("show") === "0");
  const [comments, oldAuthors, authors] = await Promise.all([readAll(/^ppt\/comments\/[^/]+\.xml$/), read("ppt/commentAuthors.xml"), read("ppt/authors.xml")]);
  const total = comments.reduce((sum, xml) => sum + tagsIn(xml, "p:cm").length + tagsIn(xml, "p188:cm").length, 0);
  const notes = (await readAll(/^ppt\/notesSlides\/notesSlide\d+\.xml$/)).filter((xml) => {
    // Every notes page has the slide number in a field, which is no note.
    const text = Array.from(xml.replace(/<a:fld[\s\S]*?<\/a:fld>/g, "").matchAll(/<a:t>([^<]*)<\/a:t>/g), ([, part]) => part).join("");
    return text.trim() !== "";
  }).length;
  return [
    ...(hidden.length > 0 ? [{ title: plural(hidden.length, "hidden slide"), what: "slide", names: hidden.map((name) => `Slide file ${/\d+/.exec(name)![0]}`) }] : []),
    ...(notes > 0 ? [{ title: "Speaker notes", what: "slides", names: [`on ${plural(notes, "slide")}`] }] : []),
    ...(total > 0 ? [{ title: plural(total, "comment"), what: "author", names: unique([...tagsIn(oldAuthors, "p:cmAuthor"), ...tagsIn(authors, "p188:author")].map((tag) => tag.get("name"))), tag: "commented" }] : []),
  ];
}

const OPEN_KINDS: Record<string, string> = { text: "OpenDocument text", spreadsheet: "OpenDocument spreadsheet", presentation: "OpenDocument presentation", graphics: "OpenDocument drawing" };

async function readOpenDocument(files: Files, { read }: Reader, type: string): Promise<Details> {
  const [meta, content] = await Promise.all([read("meta.xml"), read("content.xml")]);
  const first = textIn(meta, "meta:initial-creator");
  const last = textIn(meta, "dc:creator");
  const [, hours = "0", minutes = "0"] = /^PT(?:(\d+)H)?(?:(\d+)M)?/.exec(textIn(meta, "meta:editing-duration") ?? "") ?? [];
  const authorsOf = (blocks: string[]) => unique(blocks.map((block) => textIn(block, "dc:creator")));
  const changes = content.match(/<text:changed-region[\s\S]*?<\/text:changed-region>/g) ?? [];
  const notes = content.match(/<office:annotation[\s>][\s\S]*?<\/office:annotation>/g) ?? [];
  const ownFields = Array.from(meta.matchAll(/<meta:user-defined\s([^>]*)>([^<]*)</g), ([, tag, value]) => ({ label: readAttributes(`<p ${tag}>`).get("meta:name") ?? "Own field", value: decodeEntities(value) }));
  return {
    kind: OPEN_KINDS[type] ?? "OpenDocument file",
    people: unique([first, last, textIn(meta, "meta:printed-by")]),
    rows: [
      ...rowsOf([
        ["Author", first],
        ["Last changed by", last],
        ["Title", textIn(meta, "dc:title")],
        ["Subject", textIn(meta, "dc:subject")],
        ["Description", textIn(meta, "dc:description")],
        ["Created", asDate(textIn(meta, "meta:creation-date"))],
        ["Changed", asDate(textIn(meta, "dc:date"))],
        ["Printed", asDate(textIn(meta, "meta:print-date"))],
        ["Printed by", textIn(meta, "meta:printed-by")],
        ["Times saved", textIn(meta, "meta:editing-cycles")],
        ["Time spent editing", duration(Number(hours) * 60 + Number(minutes))],
        ["Program", textIn(meta, "meta:generator")],
      ]),
      ...ownFields.filter(({ value }) => value).slice(0, 50),
    ],
    hidden: [
      ...(changes.length > 0 ? [{ title: plural(changes.length, "tracked change"), what: "author", names: authorsOf(changes), tag: "changed text" }] : []),
      ...(notes.length > 0 ? [{ title: plural(notes.length, "comment"), what: "author", names: authorsOf(notes), tag: "commented" }] : []),
    ],
    hasMacros: count(files, /^(?:Basic|Scripts)\/.+\.(?:xml|py|js|bsh)$/) > 0 && count(files, /^Basic\/[^/]+\/(?!script-lb)[^/]+\.xml$|^Scripts\//) > 0,
  };
}

export async function describeOffice(bytes: Uint8Array, name: string): Promise<Report> {
  if (OLD_OFFICE.every((byte, index) => bytes[index] === byte))
    throw new FileError("This file is locked with a password, or it is in the old format of Office (.doc, .xls or .ppt). Open it in Word, Excel, PowerPoint or LibreOffice, save it as .docx, .xlsx or .pptx without a password, then try that one.");
  const files = readZip(bytes);
  if (!files) throw new FileError("This is not an Office file. Choose a .docx, .xlsx, .pptx, .odt, .ods or .odp file. The File Type Checker can tell what it is.");
  const parts = reader(files);
  const [, openType] = /^application\/vnd\.oasis\.opendocument\.(\w+)/.exec(await parts.read("mimetype")) ?? [];
  const { kind, people, rows, hidden, hasMacros } = openType ? await readOpenDocument(files, parts, openType) : await readMicrosoft(files, parts);

  const pictures = count(files, /(?:^|\/)(?:media|Pictures)\/[^/]+\.(?:jpe?g|png|webp|heic|tiff?)$/i);
  const embedded = count(files, /\/embeddings\/[^/]+$/);
  const lists: ReportList[] = hidden.map(({ title, what, names, tag }) => ({ title, what, items: names.slice(0, MAX_LISTED).map((value) => ({ value, tag })), about: names.length === 0 ? "The file does not say by whom." : undefined }));
  return makeReport(name, {
    notice: hasMacros
      ? { tone: "danger", title: "This file contains macros", text: "Macros are programs. Do not allow them unless you know who made the file and why it needs them." }
      : hidden.length > 0
        ? { tone: "danger", title: "This file holds more than it shows", text: `Look at this before you share it: ${hidden.map(({ title }) => title.toLowerCase()).join(", ")}.` }
        : people.length > 0
          ? { tone: "accent", title: `This file names ${people.length === 1 ? "a person" : `${people.length} people`}`, text: "Everyone who gets the file can see that. In Office, File, Info, Inspect Document removes it." }
          : { tone: "neutral", title: "No names or hidden parts found", text: "The other details are listed below." },
    rows: [{ label: "Kind", value: kind }, ...rows, { label: "Size", value: formatBytes(bytes.length) }],
    remarks: [
      ...(hidden.length > 0 && !hasMacros ? ["In Office, File, Info, Inspect Document finds and removes most of this. Keep a copy of the original."] : []),
      ...(hasMacros && hidden.length > 0 ? [`It also holds: ${hidden.map(({ title }) => title.toLowerCase()).join(", ")}.`] : []),
      ...(pictures > 0 ? [`${plural(pictures, "picture")} inside can carry details of their own, such as a location. Cropped parts can still be there too.`] : []),
      ...(embedded > 0 ? [`${plural(embedded, "other file")} ${embedded === 1 ? "is" : "are"} embedded, for example a whole workbook behind a chart.`] : []),
      ...(parts.skipped.length > 0 ? [`${plural(parts.skipped.length, "part")} of the file could not be read because of the size or damage, so something may be missing here.`] : []),
    ],
    lists: lists.map((list) => (list.items.length > 0 ? list : { ...list, items: [{ value: "Author unknown" }] })),
  });
}
