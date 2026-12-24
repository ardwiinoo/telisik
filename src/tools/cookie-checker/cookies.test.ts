import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeSite } from "@/server/fake-site";
import { checkCookies, lifetime, parseCookie, refusal } from "./cookies";

const NOW = Date.parse("2026-12-24T00:00:00Z");
const parse = (header: string, from = "https://shop.a.test/") => parseCookie(header, from, NOW);
const refused = (header: string, from?: string) => refusal(parse(header, from));

test("reads lifetimes, and Max-Age wins", () => {
  assert.equal(parse("a=1").seconds, null);
  assert.equal(parse("a=1; Expires=Fri, 25 Dec 2026 00:00:00 GMT").seconds, 86_400);
  assert.equal(parse("a=1; expires=Fri, 25 Dec 2026 00:00:00 GMT; max-age=60").seconds, 60);
  assert.deepEqual([null, 0, 90, 86_400, 30 * 86_400, 800 * 86_400].map(lifetime), ["until the browser closes", "deleted at once", "2 minutes", "24 hours", "30 days", "400 days, the most browsers allow"]);
});

test("knows which cookies browsers refuse", () => {
  assert.match(refused("a=1; SameSite=None")!, /needs Secure/);
  assert.match(refused("a=1; Secure", "http://a.test/")!, /over http/);
  assert.match(refused("a=1; Domain=b.test")!, /may not set cookies for b\.test/);
  assert.match(refused("__Host-a=1; Secure; Path=/; Domain=a.test")!, /__Host-/);
  assert.match(refused("__Secure-a=1")!, /__Secure-/);
  for (const fine of ["a=1", "a=1; SameSite=None; Secure", "a=1; Domain=.a.test", "__Host-a=1; Secure; Path=/"]) assert.equal(refused(fine), null, fine);
});

test("lists cookies of every step without their values", async () => {
  const report = await checkCookies("http://a.test/", fakeSite({
    "http://a.test/": { status: 301, headers: { location: "https://a.test/", "set-cookie": ["first=secret1; Path=/"] } },
    "https://a.test/": { headers: { "set-cookie": ["_ga=secret2; Max-Age=63072000; Domain=a.test", "old=; Max-Age=0", "sid=secret3; HttpOnly; Secure"] } },
  }));
  assert.equal(report.notice.title, "3 cookies on the first visit");
  assert.equal(report.notice.level, "caution");
  assert.match(report.notice.reasons!.join("\n"), /^1 is known to recognise visitors[\s\S]*2 are without Secure/);
  assert.deepEqual(report.lists![0].items.map(({ value }) => value), ["first", "_ga", "sid"]);
  assert.doesNotMatch(JSON.stringify(report), /secret/);
});

test("no cookies is not a promise about scripts", async () => {
  const { notice } = await checkCookies("https://a.test/", fakeSite({ "https://a.test/": {} }));
  assert.equal(notice.level, "safe");
  assert.match(notice.advice!, /scripts on the page can still/);
});

test("judges what is missing", async () => {
  const level = async (cookie: string, status = 200) => (await checkCookies("https://a.test/", fakeSite({ "https://a.test/": { status, headers: { "set-cookie": [cookie] } } }))).notice.level;
  assert.equal(await level("a=1; Secure"), "safe");
  assert.equal(await level("PHPSESSID=1; Secure; HttpOnly"), "safe");
  assert.equal(await level("PHPSESSID=1; Secure"), "caution");
  assert.equal(await level("a=1"), "caution");
  assert.equal(await level("_ga=1; Secure"), "caution");
  assert.equal(await level("a=1; Secure", 403), "caution");
});
