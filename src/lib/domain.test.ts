import assert from "node:assert/strict";
import { test } from "node:test";
import { parseDomain } from "./domain";

const accepted: Record<string, string> = {
  "example.com": "example.com",
  "  Example.COM. ": "example.com",
  "https://Example.com/page": "example.com",
  "https://user:pass@example.com:8443/a?b=c#d": "example.com",
  "example.com/path": "example.com",
  "example.com:8080": "example.com",
  "münchen.de": "xn--mnchen-3ya.de",
  "_dmarc.example.com": "_dmarc.example.com",
};
for (const [input, expected] of Object.entries(accepted)) {
  test(`accepts ${input}`, () => assert.equal(parseDomain(input), expected));
}

const rejected = [
  "",
  "   ",
  "localhost",
  "1.1.1.1",
  "http://1.1.1.1/",
  "2606:4700:4700::1111",
  "http://[2606:4700:4700::1111]/",
  "2130706433",
  "two words.com",
  "someone@example.com",
  "-bad.example.com",
  "example..com",
  `${"a".repeat(64)}.com`,
  `${"a.".repeat(127)}com`,
];
for (const input of rejected) {
  test(`rejects ${JSON.stringify(input.slice(0, 40))}`, () => assert.equal(parseDomain(input), null));
}
