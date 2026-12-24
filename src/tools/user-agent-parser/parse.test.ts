import assert from "node:assert/strict";
import { test } from "node:test";
import { parseUserAgent } from "./parse";

const rows = (text: string) => Object.fromEntries(parseUserAgent(text).rows!.map(({ label, value }) => [label, value]));

test("reads common browsers", () => {
  const cases: [string, Record<string, string>][] = [
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36", { Browser: "Chrome or a browser based on it, version 143.0.0.0", Engine: "Blink", System: "Windows 10 or 11", Device: "Computer" }],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0", { Browser: "Edge, version 143.0.0.0", Engine: "Blink", System: "Windows 10 or 11", Device: "Computer" }],
    ["Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0", { Browser: "Firefox, version 146.0", Engine: "Gecko", System: "Linux (Ubuntu)", Device: "Computer" }],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15", { Browser: "Safari, version 18.1", Engine: "WebKit", System: "macOS 10.15 or newer", Device: "Computer" }],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.6478.54 Mobile/15E148 Safari/604.1", { Browser: "Chrome, version 126.0.6478.54", Engine: "WebKit", System: "iOS 17.5", Device: "Phone" }],
    ["Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36", { Browser: "Chrome or a browser based on it, version 143.0.0.0", Engine: "Blink", System: "Android 10", Device: "Phone" }],
    ["Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0.0.0 Mobile Safari/537.36", { Browser: "Samsung Internet, version 23.0", Engine: "Blink", System: "Android 13", Device: "Phone", Model: "SM-S918B" }],
    ["Mozilla/5.0 (Windows NT 6.1; WOW64; Trident/7.0; rv:11.0) like Gecko", { Browser: "Internet Explorer, version 11.0", Engine: "Trident", System: "Windows 7", Device: "Computer" }],
  ];
  for (const [text, expected] of cases) assert.deepEqual(rows(text), expected, text);
});

test("recognises bots and programs", () => {
  assert.equal(rows("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)").Bot, "Googlebot, version 2.1");
  assert.equal(rows("facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)").Bot, "facebookexternalhit, version 1.1");
  assert.equal(rows("curl/8.5.0").Program, "curl, version 8.5.0");
  assert.equal(rows("User-Agent: python-requests/2.31.0").Program, "Python Requests, version 2.31.0");
});

test("points out what a user agent hides", () => {
  assert.match(parseUserAgent("Mozilla/5.0 (Windows NT 10.0) Chrome/1.0").notice!.text!, /Windows 11/);
  assert.match(parseUserAgent("Mozilla/5.0 (Linux; Android 10; K) Chrome/1.0 Mobile").notice!.text!, /hides/);
});

test("refuses what it does not know, and stays fast", () => {
  assert.throws(() => parseUserAgent("hello"), /Nothing/);
  const start = performance.now();
  for (const text of ["a".repeat(2_000), "Android 1; ".repeat(180), "bot-".repeat(500)]) try { parseUserAgent(text); } catch {}
  assert.ok(performance.now() - start < 500);
});
