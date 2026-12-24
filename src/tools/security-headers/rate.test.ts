import assert from "node:assert/strict";
import { test } from "node:test";
import { SafeFetchError, type SafeResponse } from "@/server/safe-fetch";
import { inspectHeaders } from "./inspect";
import { checkCookies, rateCsp, rateEmbedding, rateHeaders, rateHsts, rateHttps, rateReferrer, rateSniffing } from "./rate";

const csp = (value: string | null, reportOnly: string | null = null) => rateCsp(value, reportOnly).rating;

test("rates a well protected site good throughout, and a bare one missing", () => {
  const strong = {
    "strict-transport-security": "max-age=31536000; includeSubDomains", "content-security-policy": "default-src 'self'; frame-ancestors 'none'",
    "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "permissions-policy": "camera=()",
  };
  const rated = rateHeaders(strong, "https://a.test/", "https://a.test/");
  assert.deepEqual([...new Set(rated.map((check) => check.rating))], ["good"]);
  assert.equal(rated.length, 7);
  assert.deepEqual([...new Set(rateHeaders({}, "http://a.test/", null).map((check) => check.rating))], ["missing"]);
});

test("HTTPS is weak when http still works", () => {
  assert.equal(rateHttps("https://a.test/", "http://a.test/").rating, "weak");
  assert.equal(rateHttps("https://a.test/", null).rating, "good");
});

test("HSTS must last and be sent over HTTPS", () => {
  assert.equal(rateHsts("max-age=86400", true).rating, "weak");
  assert.equal(rateHsts("max-age=0", true).rating, "weak");
  assert.equal(rateHsts('max-age="15552000"', true).rating, "good");
  assert.equal(rateHsts("max-age=31536000", false).rating, "weak");
});

test("CSP is judged by what it does to scripts", () => {
  assert.equal(csp("script-src 'self' 'unsafe-inline'"), "weak");
  assert.equal(csp("script-src 'self' 'unsafe-inline' 'nonce-abc'"), "good");
  assert.equal(csp("script-src https: 'strict-dynamic' 'sha256-abc='"), "good");
  assert.equal(csp("default-src *"), "weak");
  assert.equal(csp("img-src 'self'"), "weak");
  assert.equal(csp("default-src 'unsafe-inline', script-src 'self'"), "good");
  assert.equal(csp(null, "default-src 'self'"), "weak");
  assert.equal(csp(null), "missing");
});

test("either header protects against embedding, and the policy wins", () => {
  assert.equal(rateEmbedding(null, "frame-ancestors 'self' https://b.test").rating, "good");
  assert.equal(rateEmbedding("SAMEORIGIN", null).rating, "good");
  assert.equal(rateEmbedding("DENY", "frame-ancestors *").rating, "weak");
  assert.equal(rateEmbedding("ALLOW-FROM https://b.test", null).rating, "weak");
  assert.equal(rateEmbedding(null, "frame-ancestors").rating, "good");
  assert.equal(rateEmbedding(null, "default-src 'self'").rating, "missing");
});

test("reads the smaller headers", () => {
  assert.equal(rateSniffing("NOSNIFF").rating, "good");
  assert.equal(rateSniffing("yes").rating, "weak");
  assert.equal(rateReferrer("no-referrer, strict-origin-when-cross-origin").rating, "good");
  assert.equal(rateReferrer("unsafe-url").rating, "weak");
});

test("names cookies without their values", () => {
  const problems = checkCookies(["session=abc123; Path=/", "ok=1; Secure; HttpOnly; SameSite=Lax", "id=x=y; secure"]);
  assert.deepEqual(problems, [{ name: "session", missing: ["Secure", "HttpOnly", "SameSite"] }, { name: "id", missing: ["HttpOnly", "SameSite"] }]);
  assert.doesNotMatch(JSON.stringify(problems), /abc123/);
});

test("checks the http version too, and survives one that does not answer", async () => {
  const asked: string[] = [];
  const result = await inspectHeaders("https://a.test/x", async (url) => {
    asked.push(url);
    if (url.startsWith("http:")) throw new SafeFetchError(502, "site_unreachable", "");
    return { url, status: 200, headers: { "set-cookie": ["a=1"] } } as unknown as SafeResponse;
  });
  assert.deepEqual(asked, ["https://a.test/x", "http://a.test/x"]);
  assert.equal(result.checks[0].rating, "good");
  assert.equal(result.cookies.total, 1);
});
