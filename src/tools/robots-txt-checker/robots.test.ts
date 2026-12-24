import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeSite } from "@/server/fake-site";
import { checkRobots } from "./check";
import { decide, matches, parseRobots, rulesFor } from "./robots";

const allowed = (text: string, path: string, agent = "Googlebot") => decide(rulesFor(parseRobots(text), agent).rules, path)?.allow ?? true;
const check = (body: string, options = {}, url = "https://a.test/") =>
  checkRobots(url, fakeSite({ "https://a.test/robots.txt": { body, headers: { "content-type": "text/plain" }, ...options } }));

test("the longest rule wins, and allow wins a tie", () => {
  const text = "User-agent: *\nDisallow: /a\nAllow: /a/b\nDisallow: /c\nAllow: /c";
  assert.equal(allowed(text, "/a/x"), false);
  assert.equal(allowed(text, "/a/b/c"), true);
  assert.equal(allowed(text, "/c"), true);
  assert.equal(allowed("User-agent: *\nDisallow:", "/"), true);
});

test("a crawler follows its own groups, all of them, and not the one for everyone", () => {
  const text = "User-agent: *\nDisallow: /\n\nuser-agent: GoogleBot\nuser-agent: Bingbot\nDisallow: /x\nCrawl-delay: 5\nDisallow: /y\n\nUser-agent: googlebot\nDisallow: /z # end";
  assert.deepEqual(["/", "/x", "/y", "/z"].map((path) => allowed(text, path)), [true, false, false, false]);
  assert.equal(allowed(text, "/z", "Bingbot"), true);
  assert.equal(allowed(text, "/", "GPTBot"), false);
});

test("understands wildcards, the end sign and codes", () => {
  for (const [pattern, path, result] of [
    ["/*.pdf$", "/a/b.pdf", true], ["/*.pdf$", "/a.pdf?x", false], ["/*.pdf", "/a.pdf?x", true], ["/a$", "/a", true], ["/a$", "/ab", false],
    ["/a*b*c", "/a1b2c3", true], ["/a*b$", "/ab", true], ["/ab*b$", "/ab", false], ["/%7Eme", "/~me", true], ["/a%2fb", "/a/b", false], ["*", "/", true],
  ] as const)
    assert.equal(matches(pattern, path), result, `${pattern} ${path}`);
});

test("many stars do not slow it down", () => {
  const start = performance.now();
  assert.equal(matches(`/${"*a".repeat(5_000)}b$`, `/${"a".repeat(8_000)}`), false);
  assert.ok(performance.now() - start < 200);
});

test("tests the path of the address and names who is blocked", async () => {
  const report = await check("User-agent: GPTBot\nDisallow: /blog\n\nSitemap: https://a.test/s.xml\nfoo", {}, "https://a.test/blog/1?x=2");
  assert.equal(report.notice.title, "Search engines may open /blog/1?x=2, 1 crawler may not");
  assert.equal(report.lists![0].items.find(({ value }) => value === "GPTBot")!.note, "Trains the models of OpenAI. Decided by Disallow: /blog.");
  assert.deepEqual(report.lists![1].items, [{ value: "https://a.test/s.xml" }]);
  assert.match(report.remarks!.join(), /ignore 1 line they do not understand, such as "foo"/);
  assert.equal((await check("User-agent: *\nDisallow: /")).notice.title, "Google may not open /");
});

test("a missing file allows everything, a failing one does not", async () => {
  assert.equal((await check("", { status: 404 })).notice.title, "No robots.txt");
  assert.equal((await check("<!DOCTYPE html><html>")).notice.title, "No robots.txt");
  assert.equal((await check("", { status: 503 })).notice.title, "robots.txt could not be read");
});
