import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeSite } from "@/server/fake-site";
import { followRedirects, formsOf } from "./follow";

const to = (location: string, status = 301) => ({ status, headers: { location } });
const HOME = "https://example.com/";

test("knows the four forms of a home page only", () => {
  assert.equal(formsOf("https://www.example.co.id/").length, 4);
  assert.deepEqual(formsOf("https://example.com/page"), []);
  assert.deepEqual(formsOf("https://shop.example.com/"), []);
});

test("a tidy site has nothing to improve", async () => {
  const report = await followRedirects("http://example.com/", fakeSite({
    [HOME]: {}, "http://example.com/": to(HOME), "http://www.example.com/": to(HOME), "https://www.example.com/": to(HOME, 308),
  }));
  assert.equal(report.notice.title, "1 redirect, to https://example.com/");
  assert.deepEqual(report.lists![0].items.map(({ tag }) => tag), ["301 permanent", "200"]);
  assert.deepEqual(report.remarks, []);
});

test("points out forms that end elsewhere or fail, a temporary step and a step back to http", async () => {
  const split = await followRedirects(HOME, fakeSite({ [HOME]: {}, "http://example.com/": to(HOME, 302), "https://www.example.com/": {} }));
  assert.equal(split.notice.title, "No redirect");
  assert.match(split.remarks!.join("\n"), /Not every form[\s\S]*http:\/\/www\.example\.com\/ does not open/);
  const page = await followRedirects("http://a.test/x", fakeSite({ "http://a.test/x": to("https://a.test/x", 302), "https://a.test/x": to("http://b.test/"), "http://b.test/": { status: 404 } }));
  assert.match(page.remarks!.join("\n"), /temporary \(302\)[\s\S]*back to HTTP/);
  assert.match(page.notice.text!, /404/);
});

test("shows the steps of a loop and of a chain that breaks", async () => {
  const loop = await followRedirects("https://a.test/x", fakeSite({ "https://a.test/x": to("https://a.test/y"), "https://a.test/y": to("https://a.test/x") }));
  assert.equal(loop.notice.title, "The redirects never end");
  const broken = await followRedirects("https://a.test/x", fakeSite({ "https://a.test/x": to("https://gone.test/") }));
  assert.equal(broken.notice.title, "The last step fails");
  assert.equal(broken.lists![0].items.at(-1)!.value, "https://gone.test/");
  await assert.rejects(followRedirects("https://gone.test/x", fakeSite({})), { code: "host_not_found" });
});
