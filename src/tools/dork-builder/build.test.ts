import assert from "node:assert/strict";
import { test } from "node:test";
import { buildQuery, EMPTY, searchUrl, type Fields } from "./build";

const google = (fields: Partial<Fields>) => buildQuery({ ...EMPTY, ...fields }, "google").query;

test("combines and cleans fields", () => {
  assert.equal(
    google({ phrase: "annual report", site: "https://example.com/", fileType: ".pdf" }),
    '"annual report" site:example.com filetype:pdf',
  );
  assert.equal(
    google({ words: " a  b ", exclude: "c -d", inTitle: "x y", inUrl: "login", after: "2026-01-01", before: "2026-12-31" }),
    "a b -c -d intitle:x intitle:y inurl:login after:2026-01-01 before:2026-12-31",
  );
  assert.equal(google({ site: "go.id/path/" }), "site:go.id/path");
});

test("quotes in the input cannot break the phrase", () => assert.equal(google({ phrase: 'a "b" c' }), '"a b c"'));

test("empty and blank fields give no query", () => {
  assert.equal(google({}), "");
  assert.equal(google({ phrase: '  " ', exclude: "-", site: "https://" }), "");
});

test("Bing leaves out what it does not support", () => {
  const fields = { ...EMPTY, words: "a", inTitle: "t", inUrl: "u", after: "2026-01-01" };
  assert.deepEqual(buildQuery(fields, "bing"), { query: "a intitle:t", leftOut: ["inUrl", "after"] });
});

test("escapes the search address", () =>
  assert.equal(searchUrl('"a&b" c', "google"), "https://www.google.com/search?q=%22a%26b%22%20c"));
