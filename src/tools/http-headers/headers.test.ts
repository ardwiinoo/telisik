import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeSite } from "@/server/fake-site";
import { headerName, listHeaders } from "./headers";

test("lists every header, repeated ones too, and explains only what it knows", async () => {
  const headers = { "content-type": "text/html", "set-cookie": ["a=1", "b=2"], "x-made-up": "1" };
  const report = await listHeaders("https://a.test/", fakeSite({ "https://a.test/": { headers } }));
  const { items } = report.lists![0];
  assert.deepEqual(items.map(({ value }) => value), ["Content-Type: text/html", "Set-Cookie: a=1", "Set-Cookie: b=2", "X-Made-Up: 1"]);
  assert.equal(items[3].note, undefined);
  assert.equal(report.notice.title, "Status 200, 4 headers");
  assert.deepEqual(report.remarks, []);
});

test("points out a version, and that an error can differ from the page", async () => {
  const report = await listHeaders("https://a.test/", fakeSite({ "https://a.test/": { status: 403, headers: { server: "Apache/2.4.1", "x-powered-by": "PHP" } } }));
  assert.equal(report.remarks!.length, 1);
  assert.match(report.notice.text!, /block automatic visits/);
});

test("writes names the usual way", () => {
  assert.equal(headerName("etag"), "ETag");
  assert.equal(headerName("x-xss-protection"), "X-XSS-Protection");
  assert.equal(headerName("cf-ray"), "CF-Ray");
});
