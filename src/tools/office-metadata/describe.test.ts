import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeZip } from "@/lib/fake-zip";
import { MAX_PART_BYTES } from "@/lib/zip";
import { describeOffice } from "./describe";

const CORE = `<cp:coreProperties><dc:title>Penawaran &amp; harga</dc:title><dc:creator>Budi Santoso</dc:creator><cp:lastModifiedBy>Sari</cp:lastModifiedBy><cp:revision>7</cp:revision><dcterms:created xsi:type="dcterms:W3CDTF">2026-03-12T02:41:00Z</dcterms:created></cp:coreProperties>`;
const APP = `<Properties><Application>Microsoft Office Word</Application><AppVersion>16.0000</AppVersion><Company>PT Contoh</Company><TotalTime>95</TotalTime></Properties>`;
const describe = (files: Record<string, string | Uint8Array>) => describeOffice(fakeZip(files), "a.docx");
const titles = (report: Awaited<ReturnType<typeof describe>>) => report.lists!.map(({ title, items }) => [title, ...items.map(({ value }) => value)]);

test("reads the properties of a Word file", async () => {
  const { notice, rows } = await describe({ "word/document.xml": "<w:p/>", "docProps/core.xml": CORE, "docProps/app.xml": APP, "docProps/custom.xml": `<Properties><property fmtid="x" pid="2" name="Proyek"><vt:lpwstr>Rahasia</vt:lpwstr></property></Properties>` });
  assert.equal(notice.title, "This file names 2 people");
  const values = Object.fromEntries(rows!.map(({ label, value }) => [label, value]));
  assert.deepEqual([values.Kind, values.Author, values["Last changed by"], values.Title, values.Created, values["Time spent editing"], values.Company, values.Proyek], ["Word document", "Budi Santoso", "Sari", "Penawaran & harga", "12 Mar 2026, 02:41 UTC", "1 hour 35 minutes", "PT Contoh", "Rahasia"]);
});

test("finds tracked changes, comments and hidden text in Word", async () => {
  const report = await describe({
    "word/document.xml": `<w:ins w:id="1" w:author="Budi"><w:r/></w:ins><w:del w:id="2" w:author="Sari"><w:r/></w:del><w:insideH w:val="x"/><w:delText>x</w:delText><w:rPr><w:vanish/></w:rPr>`,
    "word/comments.xml": `<w:comments><w:comment w:id="0" w:author="Dewi"><w:p/></w:comment></w:comments>`,
  });
  assert.deepEqual(titles(report), [["2 tracked changes", "Budi", "Sari"], ["1 comment", "Dewi"], ["Hidden text", "1 part"]]);
  assert.equal(report.notice.title, "This file holds more than it shows");
});

test("finds hidden sheets and comments in Excel", async () => {
  const report = await describe({ "xl/workbook.xml": `<sheets><sheet name="Harga" sheetId="1"/><sheet name="Modal" sheetId="2" state="veryHidden"/></sheets>`, "xl/comments1.xml": `<comments><authors><author>Budi</author><author>tc={1}</author></authors><commentList><comment ref="A1" authorId="0"/></commentList></comments>`, "xl/embeddings/oleObject1.bin": "x" });
  assert.deepEqual(titles(report), [["1 hidden sheet", "Modal"], ["1 comment", "Budi"]]);
  assert.match(report.remarks!.join(" "), /1 other file is embedded/);
});

test("finds hidden slides and notes in PowerPoint", async () => {
  const note = (text: string) => `<p:notes><a:fld type="slidenum"><a:t>3</a:t></a:fld><a:t>${text}</a:t></p:notes>`;
  const report = await describe({ "ppt/presentation.xml": "<p/>", "ppt/slides/slide1.xml": `<p:sld xmlns:p="x"/>`, "ppt/slides/slide2.xml": `<p:sld xmlns:p="x" show="0"/>`, "ppt/notesSlides/notesSlide1.xml": note("jangan sebut harga"), "ppt/notesSlides/notesSlide2.xml": note("") });
  assert.deepEqual(titles(report), [["1 hidden slide", "Slide file 2"], ["Speaker notes", "on 1 slide"]]);
});

test("reads OpenDocument files", async () => {
  const report = await describe({
    mimetype: "application/vnd.oasis.opendocument.text",
    "meta.xml": `<office:meta><meta:initial-creator>Budi</meta:initial-creator><dc:creator>Sari</dc:creator><meta:editing-duration>PT2H5M3S</meta:editing-duration><meta:generator>LibreOffice/25.8</meta:generator></office:meta>`,
    "content.xml": `<text:tracked-changes><text:changed-region><text:deletion><office:change-info><dc:creator>Dewi</dc:creator></office:change-info></text:deletion></text:changed-region></text:tracked-changes>`,
    "Basic/Standard/script-lb.xml": "<x/>",
  });
  assert.deepEqual(titles(report), [["1 tracked change", "Dewi"]]);
  assert.ok(report.rows!.some(({ value }) => value === "2 hours 5 minutes"));
  assert.notEqual(report.notice.title, "This file contains macros");
});

test("warns about macros first", async () => assert.equal((await describe({ "word/document.xml": "", "word/vbaProject.bin": "x", "docProps/core.xml": CORE })).notice.title, "This file contains macros"));

test("says when a part is too large, and still shows the rest", async () => {
  const report = await describe({ "word/document.xml": new Uint8Array(MAX_PART_BYTES + 1), "docProps/core.xml": CORE });
  assert.match(report.remarks!.join(" "), /1 part of the file could not be read/);
  assert.ok(report.rows!.some(({ value }) => value === "Budi Santoso"));
});

test("explains files that cannot be read", async () => {
  await assert.rejects(describeOffice(Uint8Array.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0]), "a.doc"), /old format/);
  await assert.rejects(describe({ "a.txt": "x" }), /not a Word/);
  await assert.rejects(describeOffice(new TextEncoder().encode("just text, more than enough"), "a.docx"), /not an Office file/);
});
