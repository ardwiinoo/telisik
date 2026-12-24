import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeJwt, formatJson } from "./decode";
import { EXAMPLE_TOKEN } from "./example";

const NOW = Date.UTC(2026, 0, 1);
const seconds = NOW / 1000;
const part = (json: string) => Buffer.from(json).toString("base64url");
const token = (payload: string, header = '{"alg":"HS256"}') => `${part(header)}.${part(payload)}.c2ln`;
const decode = (input: string) => {
  const result = decodeJwt(input, NOW);
  assert.ok(result.ok, "message" in result ? result.message : "");
  return result.token;
};

test("decodes UTF-8 and accepts a Bearer prefix", () => {
  const decoded = decode(`Bearer ${token('{"name":"Déwi 🌱"}')}`);
  assert.equal(decoded.payload, '{\n  "name": "Déwi 🌱"\n}');
  assert.equal(decoded.algorithm, "HS256");
});

test("keeps every digit of large numbers", () =>
  assert.match(decode(token('{"id":12345678901234567890}')).payload, /12345678901234567890/));

test("formats like JSON.stringify", () => {
  const value = { a: [1, { b: null }], c: {}, d: [], e: 'x{,:"]', f: -1.5e3 };
  assert.equal(formatJson(JSON.stringify(value)), JSON.stringify(value, null, 2));
});

test("reports validity", () => {
  assert.equal(decode(token(`{"exp":${seconds}}`)).validity, "expired");
  assert.equal(decode(token(`{"exp":${seconds + 1}}`)).validity, "in_period");
  assert.equal(decode(token(`{"nbf":${seconds + 1}}`)).validity, "not_yet_valid");
  assert.equal(decode(token("{}")).validity, "no_expiry");
});

test("survives impossible times", () => {
  assert.equal(decode(token('{"exp":1e300}')).times[0].time, null);
  assert.equal(decode(token('{"exp":"soon"}')).times[0].time, null);
});

test("names what is wrong", () => {
  const message = (input: string) => {
    const result = decodeJwt(input, NOW);
    assert.ok(!result.ok);
    return result.message;
  };
  assert.match(message("abc"), /has 1/);
  assert.match(message("a.b.c.d.e"), /encrypted/);
  assert.match(message(`!!.${part("{}")}.x`), /first part/);
  assert.match(message(`${part("{}")}.${part("nope")}.x`), /second part/);
  assert.match(message(`${part("{}")}.${part("[1]")}.x`), /second part/);
});

test("accepts unsigned tokens so they can be warned about", () =>
  assert.equal(decode(`${part('{"alg":"none"}')}.${part("{}")}.`).algorithm, "none"));

test("the example decodes", () => assert.equal(decode(EXAMPLE_TOKEN).times.length, 2));
