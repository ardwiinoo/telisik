import assert from "node:assert/strict";
import { test } from "node:test";
import { parseIp } from "./ip";
import { parseWebUrl } from "./web-url";

test("normalises IP addresses", () => {
  assert.equal(parseIp(" 1.1.1.1 "), "1.1.1.1");
  assert.equal(parseIp("2606:4700:4700:0:0:0:0:1111"), "2606:4700:4700::1111");
  for (const bad of ["", "1.1.1", "1.1.1.256", "1.1.1.1.", "example.com", "::g", "1.1.1.1/24"]) assert.equal(parseIp(bad), null, bad);
});

test("completes web addresses", () => {
  assert.equal(parseWebUrl("example.com"), "https://example.com/");
  assert.equal(parseWebUrl(" http://Example.com/A?b#c "), "http://example.com/A?b#c");
  assert.equal(parseWebUrl("bit.ly/abc"), "https://bit.ly/abc");
  // Kept, so the server can explain why it does not open it.
  assert.equal(parseWebUrl("http://localhost:3000"), "http://localhost:3000/");
  for (const bad of ["", "hello", "two words.com", "ftp://example.com", "javascript:alert(1)", `https://example.com/${"a".repeat(2_100)}`])
    assert.equal(parseWebUrl(bad), null, bad);
});
