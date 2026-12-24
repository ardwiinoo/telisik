import assert from "node:assert/strict";
import { test } from "node:test";
import { BARE_LINK, EMAIL, findEmails, findIps, findLinks, IPV4, IPV6, LINK, refang } from "./indicators";

test("finds links without the punctuation around them", () => {
  assert.deepEqual(findLinks("See (https://a.com/x), <http://b.com/y>. Or https://en.wikipedia.org/wiki/Foo_(bar)."), [
    "https://a.com/x", "http://b.com/y", "https://en.wikipedia.org/wiki/Foo_(bar)",
  ]);
});

test("finds emails in lowercase", () => {
  assert.deepEqual(findEmails("From: HR <Hrd.Team@Example.co.id>, cc a@b"), ["hrd.team@example.co.id"]);
});

test("finds IPv4 and IPv6 addresses", () => {
  assert.deepEqual(findIps("203.0.113.7:443 -> [2001:DB8::1]:80, 10.0.0.1."), ["203.0.113.7", "2001:db8::1", "10.0.0.1"]);
});

test("skips numbers that are not addresses", () => {
  assert.deepEqual(findIps("version 1.2.3.4.5, 999.1.1.1, 12:34:56, aa:bb:cc:dd:ee:ff, std::string, :: v1.2.3.4"), []);
});

test("finds links without https", () => {
  const found = Array.from("Daftar di bit.ly/abc atau аpple.com. Email a@b.com, https://c.com/d.html".matchAll(BARE_LINK), ([link]) => link);
  assert.deepEqual(found, ["bit.ly/abc", "аpple.com"]);
});

test("restores defanged text", () => {
  assert.equal(refang("hxxps://evil[.]com/a hXXp[:]//b(dot)com x[at]y[.]com fxp://c[.]d"), "https://evil.com/a http://b.com x@y.com ftp://c.d");
  assert.equal(refang("meet (at) noon"), "meet (at) noon");
});

test("stays fast on hostile text", () => {
  const size = 100_000;
  const texts = ["a".repeat(size), "a.".repeat(size / 2), "a-".repeat(size / 2), "1.".repeat(size / 2), ":".repeat(size), "a@".repeat(size / 2), `${"a".repeat(60)}.`.repeat(size / 61), "http://".repeat(size / 7)];
  for (const text of texts)
    for (const pattern of [LINK, EMAIL, BARE_LINK, IPV4, IPV6]) {
      const start = performance.now();
      for (const match of text.matchAll(pattern)) void match;
      const ms = performance.now() - start;
      assert.ok(ms < 1_500, `${pattern.source.slice(0, 40)} on ${text.slice(0, 5)}: ${Math.round(ms)} ms`);
    }
});
