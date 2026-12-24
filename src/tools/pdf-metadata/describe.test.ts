import assert from "node:assert/strict";
import { test } from "node:test";
import { countRevisions, describePdf } from "./describe";
import { fakePdf } from "./fake-pdf";

const describe = async (bytes: Uint8Array<ArrayBuffer>) => describePdf(bytes, "a.pdf", (await import("pdfjs-dist/legacy/build/pdf.mjs")) as unknown as Parameters<typeof describePdf>[2]);
const INFO = "/Title (Laporan) /Author (Budi Santoso) /Creator (Writer) /Producer (Contoh PDF 1.0) /CreationDate (D:20260312094100+07'00') /Divisi (Keuangan)";

test("reads properties, dates in UTC and fields of its own", async () => {
  const { notice, rows } = await describe(fakePdf({ info: INFO }));
  assert.equal(notice.title, "This PDF names its author");
  const values = Object.fromEntries(rows!.map(({ label, value }) => [label, value]));
  assert.deepEqual([values.Author, values.Title, values.Created, values.Divisi, values.Pages, values["PDF version"]], ["Budi Santoso", "Laporan", "12 Mar 2026, 02:41 UTC", "Keuangan", "1", "1.7"]);
});

test("says when there is no author", async () => assert.equal((await describe(fakePdf())).notice.title, "No author found"));

test("notices later changes", async () => {
  const bytes = fakePdf({ info: INFO, revisions: 3 });
  assert.equal(countRevisions(bytes), 3);
  const { notice, remarks } = await describe(bytes);
  assert.equal(notice.title, "This PDF was changed after it was made");
  assert.match(remarks![0], /saved 2 more times/);
});

test("a file prepared for the web is not a changed file", () => {
  const end = "startxref\n0\n%%EOF\n";
  assert.equal(countRevisions(new TextEncoder().encode(`%PDF-1.7\n1 0 obj\n<< /Linearized 1 /L 5 >>\nendobj\n${end}rest\n${end}`)), 1);
});

test("warns about scripts and lists attachments", async () => {
  const bytes = fakePdf({
    catalog: "/OpenAction << /S /JavaScript /JS (app.alert\\(1\\)) >> /Names << /EmbeddedFiles << /Names [(data.txt) 5 0 R] >> >>",
    objects: ["<< /Type /Filespec /F (data.txt) /UF (data.txt) /EF << /F 6 0 R >> >>", "<< /Type /EmbeddedFile /Length 4 >>\nstream\nhalo\nendstream"],
  });
  const { notice, lists } = await describe(bytes);
  assert.equal(notice.title, "This PDF contains scripts");
  assert.equal(lists![0].items[0].value, "data.txt");
});

test("explains files that cannot be read", async () => {
  await assert.rejects(describe(new TextEncoder().encode("hello, this is text")), /not a PDF/);
  await assert.rejects(describe(new TextEncoder().encode("%PDF-1.7\nnothing else")), /damaged/);
  const zeros = "00".repeat(32);
  const locked = fakePdf({ objects: [`<< /Filter /Standard /V 1 /R 2 /O <${zeros}> /U <${zeros}> /P -4 >>`], trailer: "/Encrypt 5 0 R /ID [<00> <00>]" });
  await assert.rejects(describe(locked), /password/);
});
