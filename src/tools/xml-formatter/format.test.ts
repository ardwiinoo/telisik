import assert from "node:assert/strict";
import { test } from "node:test";
import { formatXml } from "./format";

const run = (text: string, mode: "two" | "minify" = "two") => formatXml(text, mode, () => null).values![0].value;

test("indents and minifies", () => {
  const pretty = '<?xml version="1.0"?>\n<a x="1>0">\n  <!-- note -->\n  <b/>\n  <c>\n    <d>text</d>\n  </c>\n  <e></e>\n</a>';
  const compact = '<?xml version="1.0"?><a x="1>0"><!-- note --><b/><c><d>text</d></c><e></e></a>';
  assert.equal(run(compact), pretty);
  assert.equal(run(pretty, "minify"), compact);
});

test("leaves elements with text as they are", () => {
  for (const text of ["<p>Hello <b>big</b> <i>world</i></p>", "<a>  x  </a>", "<a><![CDATA[ <b> ]]></a>", '<a xml:space="preserve"> <b/> </a>']) assert.equal(run(text), text);
});

test("keeps a DOCTYPE with its own rules", () => {
  assert.equal(run('<!DOCTYPE a [<!ENTITY x "y">]><a><b/></a>'), '<!DOCTYPE a [<!ENTITY x "y">]>\n<a>\n  <b/>\n</a>');
});

test("explains mistakes with their place", () => {
  const cases: [string, RegExp][] = [
    ["<a>\n  <b>\n</a>", /line 3, column 1: <\/a> was found, but <b> from line 2, column 3 is still open/],
    ["<a><b></b>", /line 1, column 1: <a> is never closed/],
    ["</a>", /closes nothing/],
    ["<a/><b/>", /second one/],
    ["<a x=1/>", /not written correctly/],
    ["<a><!-- x</a>", /comment has no end/],
    ["hello", /outside/],
    ["<!-- only -->", /no XML element/],
  ];
  for (const [text, message] of cases) assert.throws(() => run(text), { message }, text);
  assert.throws(() => formatXml("<a>&x;</a>", "two", () => "error on line 1"), /cannot read this XML: error on line 1/);
});

test("handles large and deeply nested input", () => {
  const start = performance.now();
  run(`<a>${"<b c='1'><d/></b>".repeat(50_000)}</a>`);
  assert.throws(() => run("<a>".repeat(100_000)), /levels deep/);
  assert.throws(() => run(`<a ${"x ".repeat(100_000)}`), /not written correctly/);
  assert.ok(performance.now() - start < 3_000);
});
