import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeZip } from "@/lib/fake-zip";
import { describeFile } from "./describe";

const bytes = (hex: string, size = 64) => {
  const all = new Uint8Array(size);
  all.set(Buffer.from(hex.replaceAll(" ", ""), "hex"));
  return all;
};
const check = (name: string, content: Uint8Array<ArrayBuffer> | string) => describeFile(new File([content], name));
const type = async (name: string, content: Uint8Array<ArrayBuffer> | string) => (await check(name, content)).rows![0].value;

test("recognises types by content", async () => {
  const cases: [string, Uint8Array<ArrayBuffer> | string, string][] = [
    ["a.jpg", bytes("ffd8ffe0"), "JPEG image"],
    ["a.webp", bytes("52494646 01020304 57454250"), "WebP image"],
    ["a.wav", bytes("52494646 01020304 57415645"), "WAV audio"],
    ["a.heic", bytes("00000018 6674797068656963"), "HEIC photo"],
    ["a.mp4", bytes("00000018 6674797069736f6d"), "MP4 video"],
    ["a.pdf", "\n%PDF-1.7\n", "PDF document"],
    ["a.exe", bytes("4d5a9000"), "Windows program"],
    ["a.doc", bytes("d0cf11e0a1b11ae1"), "Old Office file, locked Office file or Windows installer"],
    ["a.zip", fakeZip({ "a.txt": "x" }), "ZIP archive"],
    ["a.docx", fakeZip({ "word/document.xml": "x" }), "Word document"],
    ["a.odt", fakeZip({ mimetype: "application/vnd.oasis.opendocument.text" }, { store: true }), "OpenDocument text"],
    ["a.apk", fakeZip({ "AndroidManifest.xml": "x", "META-INF/MANIFEST.MF": "x" }), "Android app"],
    ["a.jar", fakeZip({ "META-INF/MANIFEST.MF": "x" }), "Java program"],
    ["a.zip", fakeZip({ "manifest.json": "{}" }), "ZIP archive"],
    ["a.svg", `<?xml version="1.0"?>\n<svg xmlns="x"/>`, "SVG image"],
    ["a.html", "<!DOCTYPE html><html>", "Web page"],
    ["a.csv", "nama,kota\nBudi,Bandung", "Plain text"],
    ["a.dat", bytes("0102030405"), "unknown"],
  ];
  for (const [name, content, expected] of cases) assert.equal(await type(name, content), expected, name);
});

test("agrees when name and content fit", async () => {
  for (const [name, content] of [["foto.JPG", bytes("ffd8ffe0")], ["notes.md", "# halo"], ["laporan.akhir.docx", fakeZip({ "word/document.xml": "x" })]] as const) assert.equal((await check(name, content)).notice.level, "safe", name);
});

test("warns about an app that is named like a document", async () => {
  const report = await check("Undangan.pdf", fakeZip({ "AndroidManifest.xml": "x" }));
  assert.equal(report.notice.title, "This is not what its name says, but a program");
  assert.equal(report.notice.level, "danger");
  assert.match(report.notice.reasons![0], /Android app/);
});

test("warns about misleading names", async () => {
  const reasons = async (name: string, content: Uint8Array<ArrayBuffer>) => (await check(name, content)).notice.reasons!.join(" ");
  assert.match(await reasons("foto.jpg.exe", bytes("4d5a")), /two endings.*\.exe file and no \.jpg/);
  assert.match(await reasons("laporan\u202efdp.exe", bytes("4d5a")), /reading direction/);
  assert.match(await reasons(`foto.jpg${" ".repeat(40)}.exe`, bytes("4d5a")), /out of sight/);
  assert.equal((await check("foto.jpg.exe", bytes("4d5a"))).notice.level, "danger");
  assert.equal((await check("data.tar.gz", bytes("1f8b08"))).notice.level, "safe");
});

test("names a wrong ending", async () => {
  assert.equal((await check("a.png", bytes("ffd8ffe0"))).notice.title, "This is not a .png");
  assert.equal((await check("a.pdf", "just text")).notice.title, "This is not a .pdf");
  assert.equal((await check("tanpa-akhiran", bytes("ffd8ffe0"))).notice.title, "JPEG image without an ending");
});

test("a program with its own ending is still a program", async () => assert.equal((await check("game.apk", fakeZip({ "AndroidManifest.xml": "x" }))).notice.title, "Android app"));
test("scripts are text, but programs by name", async () => assert.equal((await check("run.bat", "@echo off")).notice.title, "A program (.bat)"));

test("a damaged archive is still named", async () => assert.match((await check("a.zip", fakeZip({ "a.txt": "x" }).slice(0, 40))).notice.reasons!.join(" "), /incomplete/));

test("only a file that was recognised and fits is without signs of danger", async () => {
  const level = async (name: string, content: Uint8Array<ArrayBuffer> | string) => (await check(name, content)).notice.level;
  assert.equal(await level("game.apk", fakeZip({ "AndroidManifest.xml": "x" })), "caution");
  assert.equal(await level("run.bat", "@echo off"), "caution");
  assert.equal(await level("a.png", bytes("ffd8ffe0")), "caution");
  assert.equal(await level("a.zip", fakeZip({ "a.txt": "x" }).slice(0, 40)), "caution");
  assert.equal(await level("a.dat", bytes("0102030405")), "failed");
  assert.equal(await level("tanpa-akhiran", bytes("ffd8ffe0")), "neutral");
});
