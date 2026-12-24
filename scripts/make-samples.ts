// Makes the example files that the file tools offer. Everything in them is invented.
// Run with: pnpm make:samples
import { writeFileSync } from "node:fs";
import { deflateSync, crc32 } from "node:zlib";
import encodeQR from "qr";
import { fakeZip } from "@/lib/fake-zip";
import { fakePdf } from "@/tools/pdf-metadata/fake-pdf";
import { checksum } from "@/tools/qr-code-reader/qris";

const save = (name: string, data: Uint8Array) => writeFileSync(`public/samples/${name}`, data);

/** A greyscale PNG with one value per pixel. */
function png(size: number, valueAt: (x: number, y: number) => number): Uint8Array {
  const rows = Buffer.alloc((size + 1) * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) rows[y * (size + 1) + 1 + x] = valueAt(x, y);
  const chunk = (name: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(name, "latin1"), data]);
    const [length, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
    length.writeUInt32BE(data.length);
    sum.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, sum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 0, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header), chunk("IDAT", deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
}

function qris(merchant: string, city: string): string {
  const field = (name: string, value: string) => name + String(value.length).padStart(2, "0") + value;
  const accounts = field("26", field("00", "ID.CO.CONTOH.WWW") + field("01", "936000000000000000") + field("02", "000000000000000") + field("03", "UMI")) + field("51", field("00", "ID.CO.QRIS.WWW") + field("02", "ID0000000000000") + field("03", "UMI"));
  const body = `${field("00", "01")}${field("01", "11")}${accounts}${field("52", "5812")}${field("53", "360")}${field("58", "ID")}${field("59", merchant)}${field("60", city)}${field("61", "40111")}6304`;
  return body + checksum(body);
}

const SCALE = 8;
const modules = encodeQR(qris("WARUNG CONTOH", "BANDUNG"), "raw", { border: 4 });
save("qr.png", png(modules.length * SCALE, (x, y) => (modules[Math.floor(y / SCALE)][Math.floor(x / SCALE)] ? 0 : 255)));

save("report.pdf", fakePdf({ info: "/Title (Annual report, draft 3) /Author (Sari Contoh) /Creator (Example Writer 5.2) /Producer (Example PDF Library 1.0) /CreationDate (D:20260312094100+07'00') /ModDate (D:20260314163000+07'00')", revisions: 2 }));

const W = `xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"`;
const XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;
const run = (text: string) => `<w:r><w:t xml:space="preserve">${text}</w:t></w:r>`;
save("proposal.docx", fakeZip({
  "[Content_Types].xml": `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/comments.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`,
  "_rels/.rels": `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`,
  "word/_rels/document.xml.rels": `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments" Target="comments.xml"/></Relationships>`,
  "word/document.xml": `${XML}<w:document ${W}><w:body><w:p>${run("Our price for the project is ")}<w:del w:id="1" w:author="Sari Contoh" w:date="2026-03-14T09:30:00Z"><w:r><w:delText>Rp 40,000,000</w:delText></w:r></w:del><w:ins w:id="2" w:author="Budi Contoh" w:date="2026-03-14T09:31:00Z">${run("Rp 65,000,000")}</w:ins>${run(".")}</w:p></w:body></w:document>`,
  "word/comments.xml": `${XML}<w:comments ${W}><w:comment w:id="0" w:author="Budi Contoh" w:date="2026-03-14T09:32:00Z"><w:p>${run("They can pay more.")}</w:p></w:comment></w:comments>`,
  "docProps/core.xml": `${XML}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>Proposal</dc:title><dc:creator>Sari Contoh</dc:creator><cp:lastModifiedBy>Budi Contoh</cp:lastModifiedBy><cp:revision>7</cp:revision><dcterms:created xsi:type="dcterms:W3CDTF">2026-03-12T02:41:00Z</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">2026-03-14T09:33:00Z</dcterms:modified></cp:coreProperties>`,
  "docProps/app.xml": `${XML}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Microsoft Office Word</Application><Company>PT Contoh Maju</Company><TotalTime>95</TotalTime><AppVersion>16.0000</AppVersion></Properties>`,
}));

// Has the parts that make an archive an Android app, but nothing that could run.
save("invitation.bin", fakeZip({ "AndroidManifest.xml": "Example without any content.", "classes.dex": "Example without any content." }));
