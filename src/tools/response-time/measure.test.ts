import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeSite } from "@/server/fake-site";
import { measureSite, median } from "./measure";

test("takes the middle of three visits, so that one slow visit does not count", async () => {
  assert.equal(median([900, 100, 200]), 200);
  const visits = [2_000, 100, 200].map((wait) => ({ timings: { wait } }));
  const report = await measureSite("https://a.test/", fakeSite({ "https://a.test/": visits }));
  assert.equal(report.notice.title, "Fast: 230 ms to the first byte");
  assert.deepEqual(report.lists![0].items.map(({ value }) => value), ["2,030 ms", "130 ms", "230 ms"]);
  assert.deepEqual(report.remarks, []);
});

test("names the longest part of a slow site", async () => {
  const report = await measureSite("https://a.test/", fakeSite({ "https://a.test/": { timings: { wait: 1_900 } } }));
  assert.match(report.notice.title, /^Slow: 1,930 ms/);
  assert.match(report.remarks![0], /server takes longest/);
  const far = await measureSite("https://a.test/", fakeSite({ "https://a.test/": { timings: { connect: 900, tls: 100 } } }));
  assert.match(far.notice.title, /^Could be faster/);
  assert.match(far.remarks![0], /distance/);
});

test("measures the page after redirects, and leaves out TLS for http", async () => {
  const site = fakeSite({ "http://a.test/": { status: 301, headers: { location: "http://a.test/home" } }, "http://a.test/home": { timings: { tls: null, dns: null } } });
  const report = await measureSite("http://a.test/", site);
  assert.deepEqual(site.asked, ["http://a.test/", "http://a.test/home", "http://a.test/home", "http://a.test/home"]);
  assert.match(report.remarks!.join(), /redirects once/);
  assert.ok(!report.rows!.some(({ label }) => label.includes("TLS")));
});

test("a visit without an answer is told, not hidden", async () => {
  const report = await measureSite("https://a.test/", fakeSite({ "https://a.test/": [{}, "site_timeout", {}] }));
  assert.equal(report.lists![0].items.length, 2);
  assert.match(report.remarks!.join(), /1 visit of 3 got no answer/);
});
