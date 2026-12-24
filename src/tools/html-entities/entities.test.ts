import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeEntities, encodeEntities } from "./entities";

/** Stands in for the browser's own list. */
const lookUp = (name: string) => new Map([["eacute", "é"], ["copy", "©"]]).get(name) ?? null;
const decode = (text: string) => decodeEntities(text, lookUp);

test("encodes what has a meaning in HTML", () => {
  assert.deepEqual(encodeEntities(`<a href="x">Tom & 'Jerry'</a>`).values!.map((v) => v.value), ["&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;"]);
});

test("offers plain ASCII when there are other characters", () => {
  assert.equal(encodeEntities("é 👋").values![1].value, "&#xE9; &#x1F44B;");
});

test("decodes names and numbers once", () => {
  assert.equal(decode("&lt;b&gt; &eacute;&#233;&#xE9; &amp;lt;").values![0].value, "<b> ééé &lt;");
});

test("handles numbers that are not characters", () => {
  assert.equal(decode("&#0;&#xD800;&#x110000;&#150;").values![0].value, "\ufffd\ufffd\ufffd–");
});

test("keeps and names unknown entities", () => {
  const result = decode("&foo; &copy; &constructor; a & b;");
  assert.equal(result.values![0].value, "&foo; © &constructor; a & b;");
  assert.match(result.notice!.text!, /&foo; &constructor;/);
});
