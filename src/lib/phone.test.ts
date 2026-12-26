import assert from "node:assert/strict";
import { test } from "node:test";
import { bareForm, formatMobile, localForm, parseMobile } from "./phone";

test("reads the usual ways of writing", () => {
  for (const text of ["081234567890", "0812-3456-7890", "+62 812 3456 7890", "62812.3456.7890", "0062 812 3456 7890", "+62 (0)812-3456-7890", "812 3456 7890", " (0812) 34567890 ", "\u202a+62 812\u20113456\u20117890\u202c"])
    assert.equal(parseMobile(text).number, "+6281234567890", text);
});

test("accepts 10 to 13 digits", () => {
  for (const text of ["0811123456", "0812345678901"]) assert.ok(parseMobile(text).number, text);
  for (const text of ["081112345", "08123456789012"]) assert.equal(parseMobile(text).number, undefined, text);
});

test("refuses other numbers and says why", () => {
  for (const text of ["+60 12 345 6789", "001 202 555 0100", "+1 202 555 0100"]) assert.match(parseMobile(text).error!, text.startsWith("001") ? /Indonesian mobile number/ : /another country/, text);
  for (const text of ["", "abc", "021 5551234", "+62 21 5551234", "1500888", "0800 1234567", "080012345678", "0812abc34567", "+", "0812+34567890", "0812 3456 7890 / 0813 1111 2222"]) assert.match(parseMobile(text).error!, /Indonesian mobile number, such as/, text);
});

test("writes a number", () => {
  assert.equal(formatMobile("+6281234567890"), "+62 812-3456-7890");
  assert.equal(formatMobile("+62811123456"), "+62 811-123-456");
  assert.equal(formatMobile("+62812345678901"), "+62 812-3456-78901");
  assert.equal(bareForm("+6281234567890"), "81234567890");
  assert.equal(localForm("+6281234567890"), "081234567890");
});
