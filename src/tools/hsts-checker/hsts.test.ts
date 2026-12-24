import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeSite } from "@/server/fake-site";
import { checkHsts, parseHsts } from "./hsts";

const api = (body: object | null) => (async () => (body ? Response.json(body) : new Response("", { status: 500 }))) as unknown as typeof fetch;
const NO = api({ status: "unknown", preloadedDomain: "" });
const site = (header: string | undefined, location = "https://example.com/") =>
  fakeSite({ "https://example.com/": { headers: header ? { "strict-transport-security": header } : {} }, "http://example.com/": { status: 301, headers: { location } } });
const unmet = (report: Awaited<ReturnType<typeof checkHsts>>) => report.lists![0].items.filter(({ tag }) => tag === "not met").map(({ value }) => value);

test("reads the header", () => {
  assert.deepEqual(parseHsts('Max-Age="31536000" ; includeSubDomains; preload'), { seconds: 31_536_000, subdomains: true, preload: true, unknown: [] });
  assert.deepEqual(parseHsts("max-age=1; includeSubDomains always"), { seconds: 1, subdomains: false, preload: false, unknown: ["includesubdomains always"] });
  assert.equal(parseHsts("includeSubDomains"), null);
  assert.equal(parseHsts(undefined), null);
});

test("lists what the preload list still asks for", async () => {
  assert.deepEqual(unmet(await checkHsts("example.com", site("max-age=31536000; includeSubDomains; preload"), NO)), []);
  const weak = await checkHsts("example.com", site("max-age=86400", "https://www.example.com/"), NO);
  assert.deepEqual([weak.notice.level, weak.notice.title], ["caution", "HSTS is on, but not complete"]);
  assert.deepEqual(unmet(weak), ["http leads to https on the same name", "Lasts at least a year", "Covers subdomains", "Asks to be preloaded"]);
  assert.equal(weak.notice.reasons!.length, 3);
  const full = await checkHsts("example.com", site("max-age=31536000; includeSubDomains"), NO);
  assert.deepEqual([full.notice.level, full.notice.title], ["safe", "HSTS is on"]);
});

test("tells off, invalid and forgotten apart", async () => {
  assert.equal((await checkHsts("example.com", site(undefined), NO)).notice.title, "HSTS is off");
  assert.equal((await checkHsts("example.com", site("preload"), NO)).notice.title, "The header is not valid");
  assert.equal((await checkHsts("example.com", site("max-age=0"), NO)).notice.title, "HSTS is being turned off");
  for (const header of [undefined, "preload", "max-age=0"]) assert.equal((await checkHsts("example.com", site(header), NO)).notice.level, "caution");
});

test("a domain on the list is protected through its parent too, and a failing service is not a no", async () => {
  const listed = await checkHsts("example.com", site(undefined), api({ status: "preloaded", preloadedDomain: "com" }));
  assert.match(listed.notice.title, /even on the first visit/);
  assert.equal(listed.notice.level, "safe");
  assert.equal(listed.rows!.at(-1)!.value, "yes, through com");
  const unknown = await checkHsts("example.com", site("max-age=31536000"), api(null));
  assert.equal(unknown.rows!.at(-1)!.value, "could not be checked");
});
