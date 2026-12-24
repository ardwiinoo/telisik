import assert from "node:assert/strict";
import { test } from "node:test";
import { findWarning, parseMode, toOctal, toSymbolic } from "./mode";

test("converts between octal and symbolic for every mode", () => {
  for (let mode = 0; mode <= 0o7777; mode++) {
    assert.equal(parseMode(toOctal(mode)), mode);
    assert.equal(parseMode(toSymbolic(mode)), mode, toSymbolic(mode));
  }
  assert.equal(toSymbolic(0o755), "rwxr-xr-x");
  assert.equal(toSymbolic(0o4644), "rwSr--r--");
  assert.equal(toSymbolic(0o1777), "rwxrwxrwt");
  assert.equal(toOctal(0o7), "007");
});

test("reads other ways of writing it", () => {
  const cases: Record<string, number> = { "0644": 0o644, "chmod 600 key.pem": 0o600, "-rw-r--r--@ 1 budi staff": 0o644, "drwxr-x---": 0o750, "u=rwx,go=rx": 0o755, "a=r": 0o444, "=rw": 0o666, "u=rws,g=x,o=": 0o4610 };
  for (const [text, mode] of Object.entries(cases)) assert.equal(parseMode(text), mode, text);
});

test("explains what it cannot read", () => {
  assert.throws(() => parseMode("+x"), /depends on the file/);
  for (const text of ["", "888", "75", "rwx", "hello", "12345"]) assert.throws(() => parseMode(text), /not a mode/, text);
});

test("warns about risky modes", () => {
  assert.equal(findWarning(0o777)!.title, "Everyone may write");
  assert.equal(findWarning(0o1777), null);
  assert.match(findWarning(0o4755)!.title, /rights of its owner/);
  assert.equal(findWarning(0o755), null);
});
