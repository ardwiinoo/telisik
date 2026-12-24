export type FileType = {
  name: string;
  /** Usual endings, the main one first. */
  endings: string[];
  /** Runs a program when it is opened. */
  isProgram?: true;
};

type Signature = FileType & { at?: number; bytes: string };

/** Bytes that a file of each kind starts with, in hexadecimal. "??" stands for any byte. */
const SIGNATURES: Signature[] = [
  { name: "JPEG image", endings: ["jpg", "jpeg", "jfif", "jpe"], bytes: "ffd8ff" },
  { name: "PNG image", endings: ["png", "apng"], bytes: "89504e470d0a1a0a" },
  { name: "GIF image", endings: ["gif"], bytes: "47494638" },
  { name: "WebP image", endings: ["webp"], bytes: "52494646????????57454250" },
  { name: "BMP image", endings: ["bmp", "dib"], bytes: "424d????????00000000" },
  { name: "TIFF image or camera raw file", endings: ["tif", "tiff", "dng", "nef", "cr2", "arw"], bytes: "49492a00" },
  { name: "TIFF image or camera raw file", endings: ["tif", "tiff", "dng", "nef"], bytes: "4d4d002a" },
  { name: "Icon", endings: ["ico"], bytes: "00000100" },
  { name: "Photoshop file", endings: ["psd", "psb"], bytes: "38425053" },
  { name: "HEIC photo", endings: ["heic", "heif"], at: 4, bytes: "667479706865" },
  { name: "HEIC photo", endings: ["heic", "heif"], at: 4, bytes: "667479706d696631" },
  { name: "AVIF image", endings: ["avif"], at: 4, bytes: "6674797061766966" },
  { name: "QuickTime video", endings: ["mov", "qt"], at: 4, bytes: "667479707174" },
  { name: "M4A audio", endings: ["m4a", "m4b"], at: 4, bytes: "667479704d3441" },
  { name: "MP4 video", endings: ["mp4", "m4v", "3gp", "m4a", "mov"], at: 4, bytes: "66747970" },
  { name: "AVI video", endings: ["avi"], bytes: "52494646????????41564920" },
  { name: "WAV audio", endings: ["wav"], bytes: "52494646????????57415645" },
  { name: "Matroska or WebM video", endings: ["webm", "mkv", "mka"], bytes: "1a45dfa3" },
  { name: "Ogg audio or video", endings: ["ogg", "oga", "ogv", "opus"], bytes: "4f676753" },
  { name: "MP3 audio", endings: ["mp3"], bytes: "494433" },
  { name: "MP3 audio", endings: ["mp3"], bytes: "fffb" },
  { name: "AAC audio", endings: ["aac"], bytes: "fff1" },
  { name: "FLAC audio", endings: ["flac"], bytes: "664c6143" },
  { name: "AMR audio, such as a voice note", endings: ["amr"], bytes: "2321414d52" },
  { name: "Rich Text document", endings: ["rtf", "doc"], bytes: "7b5c727466" },
  { name: "RAR archive", endings: ["rar"], bytes: "526172211a07" },
  { name: "7-Zip archive", endings: ["7z"], bytes: "377abcaf271c" },
  { name: "gzip archive", endings: ["gz", "tgz", "svgz"], bytes: "1f8b" },
  { name: "bzip2 archive", endings: ["bz2"], bytes: "425a68" },
  { name: "xz archive", endings: ["xz"], bytes: "fd377a585a00" },
  { name: "Zstandard archive", endings: ["zst"], bytes: "28b52ffd" },
  { name: "tar archive", endings: ["tar"], at: 257, bytes: "7573746172" },
  { name: "Windows cabinet archive", endings: ["cab"], bytes: "4d534346" },
  { name: "Disk image", endings: ["iso", "img"], at: 32_769, bytes: "4344303031" },
  { name: "Windows shortcut", endings: ["lnk"], isProgram: true, bytes: "4c00000001140200" },
  { name: "Linux program", endings: ["", "so", "bin", "elf"], isProgram: true, bytes: "7f454c46" },
  { name: "macOS program", endings: ["", "dylib"], isProgram: true, bytes: "cffaedfe" },
  { name: "macOS program or Java class", endings: ["", "dylib", "class"], isProgram: true, bytes: "cafebabe" },
  { name: "Android program code", endings: ["dex"], isProgram: true, bytes: "6465780a" },
  { name: "SQLite database", endings: ["sqlite", "sqlite3", "db"], bytes: "53514c69746520666f726d6174203300" },
  { name: "WebAssembly program", endings: ["wasm"], isProgram: true, bytes: "0061736d" },
  { name: "WOFF2 font", endings: ["woff2"], bytes: "774f4632" },
  { name: "WOFF font", endings: ["woff"], bytes: "774f4646" },
  { name: "OpenType font", endings: ["otf"], bytes: "4f54544f" },
  { name: "TrueType font", endings: ["ttf"], bytes: "0001000000" },
];
/** Enough for the signature that sits deepest. */
export const HEAD_BYTES = 33_000;

const PDF: FileType = { name: "PDF document", endings: ["pdf", "ai"] };
const WINDOWS: FileType = { name: "Windows program", endings: ["exe", "dll", "scr", "sys", "com"], isProgram: true };
const OLD_OFFICE: FileType = { name: "Old Office file, locked Office file or Windows installer", endings: ["doc", "xls", "ppt", "msi", "msg", "docx", "xlsx", "pptx"] };
const ZIP: FileType = { name: "ZIP archive", endings: ["zip"] };

/** Kinds of ZIP archives, by a part that only they have. */
const ARCHIVES: [part: RegExp, type: FileType][] = [
  [/^AndroidManifest\.xml$/, { name: "Android app", endings: ["apk"], isProgram: true }],
  [/^(?:base\.apk|manifest\.json|.+\.apk)$/, { name: "Package of Android apps", endings: ["xapk", "apks", "apkm", "zip"], isProgram: true }],
  [/^Payload\/[^/]+\.app\//, { name: "iPhone app", endings: ["ipa"], isProgram: true }],
  [/^word\/document\.xml$/, { name: "Word document", endings: ["docx", "docm", "dotx"] }],
  [/^xl\/workbook\.(?:xml|bin)$/, { name: "Excel workbook", endings: ["xlsx", "xlsm", "xltx", "xlsb"] }],
  [/^ppt\/presentation\.xml$/, { name: "PowerPoint presentation", endings: ["pptx", "pptm", "ppsx", "potx"] }],
  [/^META-INF\/container\.xml$/, { name: "EPUB book", endings: ["epub"] }],
  [/^META-INF\/MANIFEST\.MF$/, { name: "Java program", endings: ["jar", "war"], isProgram: true }],
];
const OPEN_DOCUMENT: Record<string, FileType> = {
  text: { name: "OpenDocument text", endings: ["odt"] },
  spreadsheet: { name: "OpenDocument spreadsheet", endings: ["ods"] },
  presentation: { name: "OpenDocument presentation", endings: ["odp"] },
};

const matches = (head: Uint8Array, { bytes, at = 0 }: Signature) => bytes.match(/../g)!.every((byte, index) => byte === "??" || head[at + index] === parseInt(byte, 16));

export function typeOfArchive(names: string[], mimetype = ""): FileType {
  const [, open] = /^application\/vnd\.oasis\.opendocument\.(\w+)/.exec(mimetype) ?? [];
  if (open && OPEN_DOCUMENT[open]) return OPEN_DOCUMENT[open];
  // A file called manifest.json alone is common in other archives.
  const found = ARCHIVES.find(([part]) => names.some((name) => part.test(name) && (name !== "manifest.json" || names.some((other) => other.endsWith(".apk")))));
  return found?.[1] ?? ZIP;
}

const TEXT_KINDS: [RegExp, FileType][] = [
  [/^#!/, { name: "Script", endings: ["sh", "py", "pl", "rb", "bash", ""], isProgram: true }],
  [/^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]{0,500}?-->\s*)?(?:<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i, { name: "SVG image", endings: ["svg"] }],
  [/^\s*(?:<!--[\s\S]{0,500}?-->\s*)?<(?:!doctype html|html|head|body|script)[\s>]/i, { name: "Web page", endings: ["html", "htm", "xhtml", "hta"] }],
  [/^\s*<\?xml/, { name: "XML text", endings: ["xml", "xsd", "xsl", "rss", "plist", "kml", "gpx"] }],
  [/^-----BEGIN [A-Z ]*PRIVATE KEY-----/, { name: "Private key", endings: ["pem", "key", ""] }],
  [/^-----BEGIN /, { name: "Certificate or key", endings: ["pem", "crt", "cer", "asc", "csr", "pub"] }],
  [/^BEGIN:VCARD/i, { name: "Contact", endings: ["vcf"] }],
  [/^BEGIN:VCALENDAR/i, { name: "Calendar", endings: ["ics"] }],
];
const TEXT: FileType = { name: "Plain text", endings: [] };

/** Null when the content matches nothing known. A ZIP archive is only recognised as such, see `typeOfArchive`. */
export function typeOfHead(head: Uint8Array): FileType | "archive" | null {
  if (head[0] === 0x50 && head[1] === 0x4b && head[2] === 3 && head[3] === 4) return "archive";
  if (head[0] === 0x4d && head[1] === 0x5a) return WINDOWS;
  if ([0xd0, 0xcf, 0x11, 0xe0].every((byte, index) => head[index] === byte)) return OLD_OFFICE;
  const found = SIGNATURES.find((signature) => matches(head, signature));
  if (found) return { name: found.name, endings: found.endings, isProgram: found.isProgram };
  // Readers accept a PDF with other bytes in front of it.
  const start = new TextDecoder("latin1").decode(head.subarray(0, 1_024));
  if (start.includes("%PDF-")) return PDF;
  return typeOfText(head);
}

function typeOfText(head: Uint8Array): FileType | null {
  const isWide = (head[0] === 0xff && head[1] === 0xfe) || (head[0] === 0xfe && head[1] === 0xff);
  if (isWide) return TEXT;
  const part = head.subarray(0, 4_000);
  // The cut can go through a character, so a broken last one does not count.
  const text = new TextDecoder("utf-8").decode(part, { stream: true });
  if (/[\0-\x08\x0e-\x1a\x1c-\x1f]/.test(text) || text.includes("\ufffd")) return null;
  return TEXT_KINDS.find(([pattern]) => pattern.test(text))?.[1] ?? TEXT;
}
