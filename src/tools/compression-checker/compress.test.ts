import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeSite } from "@/server/fake-site";
import { checkCompression } from "./compress";

const URL_ = "https://a.test/";
/** A site that knows these encodings, with the size of each. */
const site = (sizes: Record<string, number>, headers = {}) =>
  fakeSite({ [URL_]: ({ headers: asked }) => {
    const encoding = asked["accept-encoding"];
    const isKnown = encoding in sizes && encoding !== "identity";
    return { body: Buffer.alloc(sizes[encoding] ?? sizes.identity), headers: { "content-type": "text/html", vary: "Accept-Encoding", ...headers, ...(isKnown && { "content-encoding": encoding }) } };
  } });

test("compares sizes and names the best", async () => {
  const report = await checkCompression(URL_, site({ identity: 100_000, gzip: 25_000, br: 20_000 }));
  assert.equal(report.notice.title, "Compression saves 80%");
  assert.match(report.notice.text!, /^Brotli turns/);
  assert.match(report.rows![1].value, /75% smaller$/);
  assert.equal(report.rows![3].value, "not offered");
  assert.deepEqual(report.remarks, []);
});

test("advises when it is off, but not for small pages and packed files", async () => {
  assert.equal((await checkCompression(URL_, site({ identity: 100_000 }))).notice.title, "Compression is off");
  assert.equal((await checkCompression(URL_, site({ identity: 500 }))).notice.title, "Too small to compress");
  assert.equal((await checkCompression(URL_, site({ identity: 100_000 }, { "content-type": "image/png" }))).notice.title, "This file needs no compression");
});

test("misses Brotli and Vary", async () => {
  const { remarks } = await checkCompression(URL_, site({ identity: 100_000, gzip: 25_000 }, { vary: "Origin" }));
  assert.match(remarks!.join("\n"), /Brotli is not offered[\s\S]*Vary/);
});
