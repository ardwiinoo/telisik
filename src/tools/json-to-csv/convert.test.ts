import assert from "node:assert/strict";
import { test } from "node:test";
import { jsonToCsv } from "./convert";

const run = (data: unknown, separator: "comma" | "semicolon" | "tab" = "comma") => jsonToCsv(typeof data === "string" ? data : JSON.stringify(data), separator).values![0].value;

test("makes a header from every field", () => {
  assert.equal(run([{ a: 1, b: "x" }, { b: "y", c: true }, { a: null }]), "a,b,c\r\n1,x,\r\n,y,true\r\n,,");
});

test("flattens objects and keeps lists as JSON", () => {
  assert.equal(run([{ id: 1, address: { city: "Bandung", geo: { lat: -6.9 } }, tags: ["a", "b"], e: {} }]), 'id,address.city,address.geo.lat,tags,e\r\n1,Bandung,-6.9,"[""a"",""b""]",{}');
});

test("quotes only what needs it", () => {
  assert.equal(run([{ a: "x,y", b: 'say "hi"', c: "two\nlines", d: "a;b" }]), 'a,b,c,d\r\n"x,y","say ""hi""","two\nlines",a;b');
  assert.equal(run([{ a: "x,y", d: "a;b" }], "semicolon"), 'a;d\r\nx,y;"a;b"');
});

test("keeps long numbers", () => {
  assert.equal(run('[{"id":12345678901234567890,"n":1.50}]'), "id,n\r\n12345678901234567890,1.50");
});

test("accepts one object or a list of values", () => {
  assert.equal(run({ a: 1 }), "a\r\n1");
  assert.equal(run([1, "b"]), "value\r\n1\r\nb");
  assert.throws(() => run([]), /empty/);
});

test("warns about formulas, but not about negative numbers", () => {
  assert.ok(jsonToCsv('[{"a":"=1+1"}]', "comma").notice);
  assert.ok(jsonToCsv('[{"a":"-cmd"}]', "comma").notice);
  assert.equal(jsonToCsv('[{"a":-5}]', "comma").notice, undefined);
});
