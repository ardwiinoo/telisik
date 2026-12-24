import { toHex } from "@/lib/bytes";
import { FileError } from "@/lib/file-error";
import { formatBytes } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";
import type { Judgement } from "@/lib/verdict";
import { readZip } from "@/lib/zip";
import { HEAD_BYTES, typeOfArchive, typeOfHead, type FileType } from "./signatures";

/** Endings that start something on Windows, Android or macOS. */
const PROGRAMS = new Set("apk xapk apks apkm exe msi scr com bat cmd ps1 vbs vbe js jse wsf hta jar lnk pif reg cpl dmg pkg app deb rpm sh ipa appimage".split(" "));
const DOCUMENTS = new Set("pdf doc docx xls xlsx ppt pptx odt ods odp txt rtf csv jpg jpeg png gif webp heic mp3 mp4 mov avi wav zip rar".split(" "));
/** Turns the reading direction around, so "fdp.exe" can look like "exe.pdf". */
const DIRECTION = /[\u202a-\u202e\u2066-\u2069]/;
const HIDDEN_ENDING = /\s{3,}\.[^.]+$/;

async function findType(file: Blob): Promise<{ type: FileType | null; head: Uint8Array; isDamaged: boolean }> {
  const head = new Uint8Array(await file.slice(0, HEAD_BYTES).arrayBuffer());
  const type = typeOfHead(head);
  if (type !== "archive") return { type, head, isDamaged: false };
  try {
    const files = readZip(new Uint8Array(await file.arrayBuffer()))!;
    const mimetype = files.get("mimetype");
    const text = mimetype && mimetype.size < 200 ? new TextDecoder().decode(await mimetype.read()) : "";
    return { type: typeOfArchive([...files.keys()], text), head, isDamaged: false };
  } catch (error) {
    if (!(error instanceof FileError)) throw error;
    return { type: typeOfArchive([]), head, isDamaged: true };
  }
}

export async function describeFile(file: File): Promise<Report> {
  const { type, head, isDamaged } = await findType(file);
  const parts = file.name.toLowerCase().trim().split(".");
  const ending = parts.length > 1 && parts[0] !== "" ? parts.at(-1)!.trim() : "";
  const before = parts.length > 2 ? parts.at(-2)!.trim() : "";
  const isProgram = type?.isProgram || PROGRAMS.has(ending);
  // Text has no signature, so any ending can be right, except one of a file that never is text.
  const fits = type === null || (type.endings.length === 0 ? !typesNeverText.has(ending) : type.endings.includes(ending));

  const tricks = [
    ...(DIRECTION.test(file.name) ? ["The name holds an invisible sign that turns the reading direction around, so its ending looks different from what it is. That is always a trick."] : []),
    ...(DOCUMENTS.has(before) && PROGRAMS.has(ending) ? [`The name has two endings. Only the last one counts, so this is a .${ending} file and no .${before}. Many devices hide the last one.`] : []),
    ...(HIDDEN_ENDING.test(file.name) ? ["Many spaces push the real ending of the name out of sight."] : []),
  ];

  const notice = ((): Judgement => {
    const content = `The content is: ${type?.name ?? "unknown"}`;
    if (isProgram && type && !fits)
      return { level: "danger", title: "This is not what its name says, but a program", reasons: [content, `The name ${ending ? `ends in .${ending}` : "has no ending"}`, ...tricks], advice: "Do not open it, and delete it when you did not expect it." };
    if (tricks.length > 0) return { level: isProgram ? "danger" : "caution", title: "The name of this file is misleading", reasons: tricks, advice: "Do not open it. An honest sender has no reason for this." };
    if (isProgram) return { level: "caution", title: type?.isProgram ? type.name : `A program (.${ending})`, reasons: ["Opening it runs or installs a program"], advice: "Open it only when you got it from the official shop or site of the maker, never from a chat." };
    if (!type) return { level: "failed", title: "Unknown type", reasons: ["The content matches none of the types this tool knows. That happens with rare, damaged and encrypted files."], advice: "Open it only when you know who made it and what it is." };
    if (isDamaged) return { level: "caution", title: "A damaged archive", reasons: ["It is incomplete, so its real kind could not be determined."], advice: "Download it again, or ask the sender for a new copy." };
    if (!ending && !fits) return { level: "neutral", title: `${type.name} without an ending`, reasons: [content], advice: `Add .${type.endings[0]} to the name to open it.` };
    if (!fits) return { level: "caution", title: `This is not a .${ending}`, reasons: [content], advice: "Be careful when it came from a stranger. It can also be an accident, for example after renaming it." };
    return { level: "safe", title: type.name, reasons: [ending ? "The name and the content agree" : "The name has no ending, and the content is plain"], advice: "Open it only when you know the sender. This is no guarantee, because documents can carry attacks too." };
  })();

  return makeReport(file.name, {
    notice,
    rows: [
      { label: "Type by content", value: type?.name ?? "unknown" },
      { label: "Ending of the name", value: ending ? `.${ending}` : "none" },
      ...(type && type.endings.filter(Boolean).length > 0 ? [{ label: "Usual endings", value: type.endings.filter(Boolean).map((item) => `.${item}`).join(" ") }] : []),
      { label: "Size", value: formatBytes(file.size) },
      { label: "First bytes", value: toHex(head.subarray(0, 16), " ") },
    ],
    links: isProgram || !fits ? [{ label: "Check the file against known malware", href: "/tools/file-hash-checker" }] : [],
  });
}

const typesNeverText = new Set("pdf doc docx xls xlsx ppt pptx odt ods odp jpg jpeg png gif webp heic avif bmp tif tiff mp3 mp4 m4a mov avi mkv webm wav ogg flac zip rar 7z gz exe msi apk dll jar iso ttf otf woff woff2".split(" "));
