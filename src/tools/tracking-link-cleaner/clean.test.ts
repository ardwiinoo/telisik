import assert from "node:assert/strict";
import { test } from "node:test";
import { InputError } from "@/lib/text-tool";
import { cleanLink, cleanText } from "./clean";

const link = (text: string) => cleanLink(text).link;

test("removes trackers and lists them", () => {
  const { link, removed } = cleanLink("https://example.com/p?id=7&utm_source=mail&fbclid=abc#top");
  assert.equal(link, "https://example.com/p?id=7#top");
  assert.deepEqual(removed, ["utm_source=mail", "fbclid=abc"]);
  assert.equal(cleanLink("https://example.com/?utm_source=a").link, "https://example.com/");
});

test("leaves everything else exactly as it was", () => {
  for (const same of ["https://example.com/a%20b?q=a+b&empty=&&x[]=1#utm_source=x", "https://example.com/?s=search&t=1", "https://example.com?", "https://example.com/?%E0%A4%A=1"])
    assert.deepEqual(cleanLink(same), { link: same, removed: [] });
});

test("removes short names only on the site that uses them for tracking", () => {
  assert.equal(link("https://youtu.be/dQw4w9WgXcQ?si=abc&t=42"), "https://youtu.be/dQw4w9WgXcQ?t=42");
  assert.equal(link("https://x.com/a/status/1?s=20&t=xyz"), "https://x.com/a/status/1");
  assert.equal(link("https://notx.com/a?s=20"), "https://notx.com/a?s=20");
});

test("unwraps redirect pages, also nested ones", () => {
  const inner = "https://shop.example/a?id=1&utm_medium=x";
  const facebook = `https://l.facebook.com/l.php?u=${encodeURIComponent(inner)}&h=AT0`;
  const { link, removed } = cleanLink(`https://www.google.com/url?q=${encodeURIComponent(facebook)}&sa=D`);
  assert.equal(link, "https://shop.example/a?id=1");
  assert.deepEqual(removed, ["redirect through www.google.com", "redirect through l.facebook.com", "utm_medium=x"]);
});

test("does not unwrap to something that is not a web address", () => {
  const link = "https://www.google.com/url?q=javascript:alert(1)";
  assert.equal(cleanLink(link).link, link);
});

test("cleans every link in a text", () => {
  const { values, lists } = cleanText("Lihat https://a.com/?gclid=1, lalu https://b.com/x.");
  assert.deepEqual(values, [{ label: "Clean text", value: "Lihat https://a.com/, lalu https://b.com/x." }]);
  assert.deepEqual(lists![0].items, [{ value: "gclid=1", note: "from the link to a.com" }]);
});

test("accepts a single link without https", () => {
  assert.deepEqual(cleanText("example.com/a?fbclid=1").values, [{ label: "Clean link", value: "example.com/a" }]);
});

test("says when there is no link or no tracker", () => {
  assert.throws(() => cleanText("hello there"), InputError);
  assert.equal(cleanText("https://a.com/").notice!.title, "No known trackers found");
});
