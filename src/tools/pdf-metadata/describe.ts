import type * as PdfJs from "pdfjs-dist";
import { FileError } from "@/lib/file-error";
import { formatBytes, formatTime, plural } from "@/lib/format";
import { makeReport, type Report } from "@/lib/report";

type Library = Pick<typeof PdfJs, "getDocument" | "PasswordException" | "PDFDateString" | "VerbosityLevel">;

/**
 * How often the file was saved in total. Programs often add changes at the end, so earlier versions
 * stay inside. A file prepared for the web ("linearized") has one end marker more from the start.
 */
export function countRevisions(bytes: Uint8Array): number {
  const text = new TextDecoder("latin1").decode(bytes);
  const ends = text.match(/startxref\s+\d+\s+%%EOF/g)?.length ?? 0;
  const isLinearized = /\/Linearized\s/.test(text.slice(0, 2_048));
  return Math.max(1, ends - (isLinearized ? 1 : 0));
}

const LABELS: Record<string, string> = { Title: "Title", Author: "Author", Subject: "Subject", Keywords: "Keywords", Creator: "Written with", Producer: "Turned into PDF by", CreationDate: "Created", ModDate: "Changed" };

export async function describePdf(bytes: Uint8Array<ArrayBuffer>, name: string, pdfjs: Library): Promise<Report> {
  if (!new TextDecoder("latin1").decode(bytes.subarray(0, 1_024)).includes("%PDF-")) throw new FileError("This is not a PDF. The File Type Checker can tell what it is.");
  const revisions = countRevisions(bytes);
  // The library takes the memory over, so it gets a copy.
  const task = pdfjs.getDocument({ data: bytes.slice(), verbosity: pdfjs.VerbosityLevel.ERRORS });
  try {
    const pdf = await task.promise.catch((error) => {
      if (error instanceof pdfjs.PasswordException) throw new FileError("This PDF is locked with a password, so its details cannot be read. Open it, print it to a new PDF, then try that one.");
      throw new FileError("This PDF is damaged and cannot be opened.");
    });
    const [{ info, metadata }, attachments, scripts] = await Promise.all([pdf.getMetadata(), pdf.getAttachments(), pdf.getJSActions()]);
    const facts = info as Record<string, unknown>;

    const read = (key: string) => {
      const value = facts[key];
      if (typeof value !== "string" || !value.trim()) return null;
      const date = key.endsWith("Date") ? pdfjs.PDFDateString.toDateObject(value) : null;
      return date ? formatTime(date.toISOString()) : value.trim();
    };
    const rows = Object.entries(LABELS).flatMap(([key, label]) => {
      const value = read(key);
      return value ? [{ label, value }] : [];
    });
    const custom = facts.Custom instanceof Map ? Array.from(facts.Custom as Map<string, unknown>) : [];
    rows.push(...custom.filter(([, value]) => typeof value === "string" || typeof value === "number").map(([label, value]) => ({ label, value: String(value) })));

    const author = read("Author") ?? textOf(metadata?.get("dc:creator"));
    if (author && !read("Author")) rows.unshift({ label: "Author", value: author });
    const files = Array.from(attachments?.values() ?? [], ({ filename }) => filename);
    const isSigned = facts.IsSignaturesPresent === true;
    rows.push({ label: "Pages", value: String(pdf.numPages) }, { label: "Size", value: formatBytes(bytes.length) }, { label: "PDF version", value: String(facts.PDFFormatVersion ?? "unknown") });

    const remarks = [
      ...(revisions > 1 ? [`It was saved ${plural(revisions - 1, "more time", "more times")} after it was made, by adding to the end. Older versions, also of text that was removed or covered, can still be inside.`] : []),
      ...(facts.IsEncrypted === true || facts.EncryptFilterName ? ["Its use is restricted, for example printing or copying. Not every program obeys that."] : []),
      ...(isSigned ? ["It has a digital signature. Whether that is valid is not checked here. Open it in a PDF reader for that."] : []),
      ...(scripts ? ["It has scripts inside. Forms use them, but so do attacks. Open it only when you trust the sender."] : []),
      ...(files.length > 0 ? ["It has other files attached. Do not open them unless you expected them."] : []),
    ];
    return makeReport(name, {
      notice: scripts
        ? { tone: "danger", title: "This PDF contains scripts", text: "An ordinary document does not need them." }
        : revisions > 1
          ? { tone: "danger", title: "This PDF was changed after it was made", text: "That can be harmless, such as a filled in form or a signature. It can also mean that the content was edited." }
          : author
            ? { tone: "accent", title: "This PDF names its author", text: "Everyone who gets the file can see the name. To share it without, print it to a new PDF." }
            : { tone: "neutral", title: "No author found", text: "The other details are listed below." },
      rows,
      remarks,
      lists: [{ title: "Attached files", what: "file", items: files.map((value) => ({ value })) }],
    });
  } finally {
    await task.destroy();
  }
}

/** The library gives lists for some fields and text for others. */
const textOf = (value: unknown): string | null => (Array.isArray(value) ? value.filter(Boolean).join(", ") : typeof value === "string" ? value.trim() : "") || null;
