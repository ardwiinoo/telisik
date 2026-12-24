import assert from "node:assert/strict";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { fakeSite } from "@/server/fake-site";
import { checkSitemap, parseSitemap } from "./sitemap";

const urlset = (...entries: string[]) => `<?xml version="1.0"?><urlset xmlns="x">${entries.map((entry) => `<url>${entry}</url>`).join("")}</urlset>`;
const page = (path: string, changed = "2026-12-01") => `<loc>https://a.test${path}</loc><lastmod>${changed}</lastmod>`;
const robots = { body: "Sitemap: https://a.test/map.xml" };

test("reads addresses with codes, CDATA, dates and image tags", () => {
  const { kind, entries } = parseSitemap(urlset("<loc> https://a.test/?a=1&amp;b=2 </loc><image:image><image:loc>https://a.test/i.png</image:loc></image:image>", "<loc><![CDATA[https://a.test/c]]></loc><lastmod>2026-01-02</lastmod>"))!;
  assert.equal(kind, "pages");
  assert.deepEqual(entries, [{ url: "https://a.test/?a=1&b=2", changed: null }, { url: "https://a.test/c", changed: "2026-01-02" }]);
  assert.equal(parseSitemap("https://a.test/1\nhttps://a.test/2")!.entries.length, 2);
  assert.equal(parseSitemap("<html><body>https://a.test</body></html>"), null);
  assert.equal(parseSitemap(""), null);
});

test("finds the sitemap in robots.txt, also when it is a compressed file", async () => {
  const site = fakeSite({ "https://a.test/robots.txt": { body: "Sitemap: https://a.test/map.xml.gz" }, "https://a.test/map.xml.gz": { body: gzipSync(urlset(page("/"), page("/b", "2026-12-20T10:00:00Z"))) } });
  const report = await checkSitemap("https://a.test/blog", site);
  assert.equal(report.notice.title, "2 pages");
  assert.deepEqual(report.rows, [{ label: "Sitemap", value: "https://a.test/map.xml.gz" }, { label: "Last change", value: "20 Dec 2026" }]);
  assert.deepEqual(report.remarks, []);
});

test("follows an index and says what was not counted", async () => {
  const parts = Array.from({ length: 12 }, (_, i) => `https://a.test/${i}.xml`);
  const index = `<sitemapindex>${parts.map((url) => `<sitemap><loc>${url}</loc></sitemap>`).join("")}</sitemapindex>`;
  const site = fakeSite({ "https://a.test/robots.txt": robots, "https://a.test/map.xml": { body: index }, ...Object.fromEntries(parts.slice(0, 9).map((url) => [url, { body: urlset(page("/x")) }])) });
  const report = await checkSitemap("https://a.test/", site);
  assert.equal(report.notice.title, "At least 9 pages in 12 sitemaps");
  assert.match(report.remarks!.join(), /1 part of the index could not be read, such as https:\/\/a\.test\/9\.xml[\s\S]*Only the first 10/);
  assert.equal(site.asked.length, 12);
});

test("points out addresses that search engines ignore", async () => {
  const body = urlset(page("/"), "<loc>/relative</loc>", "<loc>https://b.test/</loc>", "<loc>http://a.test/old</loc>");
  const report = await checkSitemap("https://a.test/", fakeSite({ "https://a.test/robots.txt": { status: 404 }, "https://a.test/sitemap.xml": { body } }));
  const remarks = report.remarks!.join("\n");
  for (const pattern of [/1 address is not complete/, /1 address leads to another host/, /1 address still uses http/, /not named in robots\.txt/]) assert.match(remarks, pattern);
});

test("tells a missing sitemap from a broken one", async () => {
  const none = await checkSitemap("https://a.test/", fakeSite({ "https://a.test/robots.txt": { status: 404 }, "https://a.test/sitemap.xml": { status: 404 }, "https://a.test/sitemap_index.xml": { body: "<html>" } }));
  assert.equal(none.notice.title, "No sitemap found");
  const broken = await checkSitemap("https://a.test/sitemap.xml", fakeSite({ "https://a.test/sitemap.xml": { body: "<html>" } }));
  assert.equal(broken.notice.title, "This is not a sitemap");
  await assert.rejects(checkSitemap("https://gone.test/", fakeSite({})), { code: "host_not_found" });
});
