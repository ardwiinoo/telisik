import assert from "node:assert/strict";
import { test } from "node:test";
import encodeQR from "qr";
import { explainCode } from "./explain";
import { findCode } from "./find-code";
import { checksum, readPayment } from "./qris";

const field = (name: string, value: string) => name + String(value.length).padStart(2, "0") + value;
/** A made-up merchant. */
export function fakeQris({ amount = "", name = "WARUNG CONTOH" } = {}) {
  const body = [
    field("00", "01"),
    field("01", amount ? "12" : "11"),
    field("26", field("00", "ID.CO.CONTOH.WWW") + field("01", "936000000000000000") + field("02", "000000000000000") + field("03", "UMI")),
    field("51", field("00", "ID.CO.QRIS.WWW") + field("02", "ID0000000000000") + field("03", "UMI")),
    field("52", "5812"),
    field("53", "360"),
    amount && field("54", amount),
    field("58", "ID"),
    field("59", name),
    field("60", "BANDUNG"),
    field("61", "40111"),
    "6304",
  ].join("");
  return body + checksum(body);
}

function draw(text: string, { scale = 4, dark = 0, light = 255 } = {}) {
  const modules = encodeQR(text, "raw", { border: 4 });
  const size = modules.length * scale;
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) data.fill(modules[Math.floor(y / scale)][Math.floor(x / scale)] ? dark : light, (y * size + x) * 4, (y * size + x) * 4 + 3);
  return { data, width: size, height: size };
}

test("reads dark and light codes, and explains a picture without one", () => {
  assert.equal(findCode(draw("https://example.com/menu")), "https://example.com/menu");
  assert.equal(findCode(draw("halo dunia", { dark: 255, light: 20 })), "halo dunia");
  assert.throws(() => findCode({ data: new Uint8ClampedArray(200 * 200 * 4).fill(255), width: 200, height: 200 }), /No QR code/);
});

test("the checksum matches the known value of CRC-16/CCITT-FALSE", () => assert.equal(checksum("123456789"), "29B1"));

test("reads QRIS codes", () => {
  const payment = readPayment(fakeQris({ amount: "25000" }))!;
  assert.deepEqual([payment.isQris, payment.isIntact, payment.isDynamic, payment.merchant, payment.city, payment.amount, payment.currency, payment.provider], [true, true, true, "WARUNG CONTOH", "BANDUNG", "25000", "IDR", "ID.CO.CONTOH.WWW"]);
  const report = explainCode(fakeQris());
  assert.equal(report.notice.title, "A QRIS payment to WARUNG CONTOH");
  assert.ok(report.rows!.some(({ label, value }) => label === "Amount" && value === "you enter it yourself"));
});

test("warns about a changed payment code", () => {
  const changed = fakeQris().replace("WARUNG CONTOH", "WARUNG PALSUU");
  assert.equal(explainCode(changed).notice.title, "Do not pay this code");
  assert.equal(readPayment("000201 not a payment"), null);
});

test("explains links", () => {
  const report = explainCode("https://example.com/menu?table=4");
  assert.equal(report.notice.title, "A link to example.com");
  assert.ok(report.links!.every(({ href }) => href.startsWith("/tools/") && href.includes("#q=")));
  assert.equal(explainCode("https://klikbca-login.com/").notice.level, "danger");
  assert.equal(explainCode("https://xn--80ak6aa92e.com/").notice.level, "danger");
  const app = explainCode("http://bca.co.id@example.com/app.apk").notice;
  assert.equal(app.level, "danger");
  assert.match(app.reasons!.join(" "), /goes to example\.com.*not encrypted/);
});

test("judges links, and only explains the rest", () => {
  const level = (text: string) => explainCode(text).notice.level;
  assert.equal(level("https://example.com/menu"), "safe");
  for (const text of ["https://bit.ly/abc", "http://example.com/", "https://bca.co.id@example.com/", "https://ехample.com/", "otpauth://totp/a?secret=A"]) assert.equal(level(text), "caution", text);
  for (const text of [fakeQris(), "WIFI:S:Gratis;;", "tel:+62800", "Meja 4", "gojek://pay/1"]) assert.equal(level(text), "neutral", text);
  assert.equal(level(fakeQris().replace("WARUNG", "WARONG")), "danger");
});

test("explains Wi-Fi, with escaped characters", () => {
  const { notice, rows } = explainCode("WIFI:T:WPA;S:Kafe\\; Kita;P:kopi\\:susu\\\\1;H:true;;");
  assert.equal(notice.title, "Joins the Wi-Fi network Kafe; Kita");
  assert.deepEqual(rows!.map(({ value }) => value), ["Kafe; Kita", "WPA", "kopi:susu\\1"]);
  assert.match(explainCode("WIFI:S:Gratis;;").remarks![0], /no password/);
});

test("explains contacts and other kinds", () => {
  const card = explainCode("BEGIN:VCARD\r\nVERSION:3.0\r\nN:Santoso;Budi;;;\r\nFN:Budi Santoso\r\nTEL;TYPE=CELL:+62800000000\r\nEND:VCARD");
  assert.deepEqual(card.rows, [{ label: "Name", value: "Budi Santoso" }, { label: "Phone", value: "+62800000000" }]);
  assert.deepEqual(explainCode("MECARD:N:Santoso,Budi;TEL:0800;;").rows!.map(({ value }) => value), ["Santoso,Budi", "0800"]);
  const kinds = { "otpauth://totp/a?secret=A": "The key of a two-step login", "tel:+62800": "Calls a phone number", "gojek://pay/1": "Opens an app", "Meja 4": "Plain text", "12:30": "Plain text", "Catatan: bawa payung": "Plain text", "https://": "Plain text" };
  for (const [text, title] of Object.entries(kinds)) assert.equal(explainCode(text).notice.title, title, text);
});
