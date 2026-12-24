import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeSite } from "@/server/fake-site";
import { decodePage, previewLink, readTags } from "./preview";

const PNG = Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), Buffer.alloc(20)]);
const URL_ = "https://a.test/post";
const preview = (body: string, image?: object | string) => previewLink(URL_, fakeSite({ [URL_]: { body }, ...(image && { "https://a.test/i.png": image }) }));

test("uses the tags for sharing first", async () => {
  const report = await preview(`<title>Page</title><meta property="og:title" content="Tom &amp; Ann's > day"><meta content='Text' name=description><meta property=og:description content="More"><meta property="og:image" content="https://a.test/i.png"><meta name="twitter:card" content="summary_large_image">`, { body: PNG });
  assert.equal(report.preview.title, "Tom & Ann's > day");
  assert.equal(report.preview.description, "More");
  assert.match(report.preview.image!, /^data:image\/png;base64,iVBOR/);
  assert.equal(report.notice.title, "The link has a complete preview");
  assert.deepEqual(report.remarks, []);
});

test("falls back to the title of the page and lists what is missing", async () => {
  const report = await preview("<html><title>\n Hello &#8211; World </title>");
  assert.equal(report.preview.title, "Hello – World");
  assert.equal(report.preview.site, "a.test");
  assert.equal(report.remarks!.length, 3);
});

test("does not pass on an image that is none, too large or gone", async () => {
  const page = '<meta property="og:image" content="/i.png">';
  assert.match((await preview(page, { body: "<svg onload=alert(1)>" })).preview.imageProblem!, /not a PNG/);
  assert.match((await preview(page, { body: Buffer.concat([PNG, Buffer.alloc(2_000_000)]) })).preview.imageProblem!, /larger than 2 MB/);
  assert.match((await preview(page, { status: 404 })).preview.imageProblem!, /404/);
  const blocked = await preview(page, "blocked_address");
  assert.match(blocked.preview.imageProblem!, /could not be loaded/);
  assert.match(blocked.remarks!.join(), /not complete/);
});

test("ignores tags in comments and scripts", () => {
  const { metas, title } = readTags('<!-- <title>No</title> --><script>"<title>No</title>"</script><title>Yes</title><meta name="Robots" content="noindex"><meta name="robots" content="all">');
  assert.equal(title, "Yes");
  assert.equal(metas.get("robots"), "noindex");
});

test("reads other character sets, and damaged pages quickly", () => {
  assert.equal(decodePage(Buffer.from([0xe9]), "text/html; charset=iso-8859-1"), "é");
  assert.equal(decodePage(Buffer.from('<meta charset="windows-1252">\xe9', "latin1")).at(-1), "é");
  assert.equal(decodePage(Buffer.from("é"), "text/html; charset=made-up"), "é");
  const start = performance.now();
  readTags("<meta ".repeat(150_000));
  readTags("<!--".repeat(200_000));
  readTags("<script ".repeat(100_000));
  readTags(`<meta ${"a".repeat(900_000)}`);
  readTags("<meta content='".repeat(60_000));
  assert.ok(performance.now() - start < 500, `${performance.now() - start}`);
});
