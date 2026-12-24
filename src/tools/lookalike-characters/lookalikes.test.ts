import assert from "node:assert/strict";
import { test } from "node:test";
import { domainToUnicode } from "node:url";
import { findLookalikes } from "./explain";
import { inspect } from "./lookalikes";
import { decodeLabel } from "./punycode";

const codes = (text: string) => inspect(text).findings.map((finding) => finding.code);

test("finds an imitated letter in a domain", () => {
  const { plain, findings } = inspect("аpple.com");
  assert.equal(plain, "apple.com");
  assert.deepEqual(findings, [{ char: "а", code: "U+0430", position: 1, note: 'Cyrillic, looks like "a"' }]);
});

test("finds a name that is imitated completely, also inside a Russian text", () => {
  assert.equal(inspect("аррӏе.com").plain, "apple.com");
  assert.equal(inspect("Откройте аррӏе.com сейчас").plain, "Откройте apple.com сейчас");
});

test("leaves other languages alone", () => {
  for (const text of ["Он не хочет сок, а чай у нас есть.", "Καλημέρα, το νερό και ο ήλιος", "Café Zürich, naïve", "こんにちは", "नमस्ते क्‍ष", "👨‍👩‍👧 🏴󠁧󠁢󠁥󠁮󠁧󠁿 ❤️"]) assert.deepEqual(codes(text), [], text);
});

test("finds invisible and direction-changing characters", () => {
  assert.deepEqual(codes("pay\u200bpal \u202egpj.exe\ufeff"), ["U+200B", "U+202E", "U+FEFF"]);
  assert.equal(inspect("pay\u200bpal").plain, "paypal");
});

test("finds styled letters", () => {
  assert.equal(inspect("ｇｏｏｇｌｅ 𝐛𝐚𝐧𝐤").plain, "google bank");
});

test("decodes xn-- names like Node does", () => {
  for (const name of ["xn--mnchen-3ya", "xn--pple-43d", "xn--80ak6aa92e", "xn--fsqu00a", "xn--wgv71a119e"]) assert.equal(decodeLabel(name), domainToUnicode(`${name}.com`).replace(/\.com$/, ""));
  assert.equal(decodeLabel("xn--mnchen-3y!"), null);
  assert.equal(decodeLabel("xn--9"), null);
});

test("inspects the decoded name", () => {
  const { values, notice } = findLookalikes("https://xn--80ak6aa92e.com/login");
  assert.deepEqual(values, [{ label: "Decoded name", value: "https://аррӏе.com/login" }, { label: "What it imitates", value: "https://apple.com/login" }]);
  assert.deepEqual([notice!.level, notice!.title], ["danger", "This imitates Apple"]);
});

test("judges known names, other hidden letters and clean text", () => {
  const level = (text: string) => findLookalikes(text).notice!.level;
  for (const text of ["https://www.pаypal.com/login", "klikbca-login.com", "Open paypal.com.secure-check.com now", "pay\u200bpal.com"]) assert.equal(level(text), "danger", text);
  for (const text of ["Rаhаsiа", "münсhen.de", "Bаnk BCA"]) assert.equal(level(text), "caution", text);
  for (const text of ["münchen.de", "https://www.paypal.com/", "Laporan google.pdf", "Halo, apa kabar?"]) assert.equal(level(text), "safe", text);
});

test("stays fast on a long text", () => {
  const start = performance.now();
  inspect("аpple Он не ".repeat(20_000));
  assert.ok(performance.now() - start < 3_000);
});
