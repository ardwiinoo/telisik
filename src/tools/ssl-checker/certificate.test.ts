import assert from "node:assert/strict";
import type { DetailedPeerCertificate } from "node:tls";
import { test } from "node:test";
import { ToolError } from "@/lib/tool-error";
import type { TlsAnswer } from "@/server/safe-tls";
import { checkCertificate } from "./certificate";

const NOW = Date.parse("2026-12-24T12:00:00Z");
const root = { subject: { O: "Root" }, fingerprint256: "R" } as unknown as DetailedPeerCertificate;
root.issuerCertificate = root;
const middle = { subject: { CN: "R12", O: "Let's Encrypt" }, fingerprint256: "M", issuerCertificate: root };
const check = (answer: Partial<TlsAnswer> = {}, certificate = {}) =>
  checkCertificate("a.test", async () => ({
    problem: null, protocol: "TLSv1.3", cipher: "TLS_AES_128_GCM_SHA256", speaks: "h2", ...answer,
    certificate: {
      subject: { CN: "a.test" }, issuer: middle.subject, subjectaltname: "DNS:a.test, DNS:*.a.test, IP Address:192.0.2.1", bits: 2048,
      valid_from: "Dec  1 00:00:00 2026 GMT", valid_to: "Mar  1 00:00:00 2027 GMT", serialNumber: "01", fingerprint256: "S", issuerCertificate: middle, ...certificate,
    } as unknown as DetailedPeerCertificate,
  }), NOW);

test("shows a valid certificate with its names and chain", async () => {
  const report = await check();
  assert.equal(report.notice.title, "Valid for another 66 days");
  assert.equal(report.notice.level, "safe");
  assert.deepEqual(report.remarks, []);
  assert.deepEqual(report.lists![0].items.map(({ value }) => value), ["a.test", "*.a.test", "192.0.2.1"]);
  assert.deepEqual(report.lists![1].items, [{ value: "a.test", tag: "the site" }, { value: "R12, Let's Encrypt", tag: "intermediate" }, { value: "Root", tag: "root" }]);
  assert.equal(report.rows!.find(({ label }) => label === "Valid until")!.value, "1 Mar 2027, 00:00 UTC");
});

test("warns shortly before the end", async () => {
  const { notice } = await check({}, { valid_to: "Dec 28 00:00:00 2026 GMT" });
  assert.equal(notice.title, "Valid, but expires in 3 days");
  assert.equal(notice.level, "caution");
  assert.equal((await check({}, { valid_to: "Dec 24 20:00:00 2026 GMT" })).notice.title, "Valid, but expires today");
});

test("says why a certificate is not trusted, and does not hide a second problem", async () => {
  assert.equal((await check({ problem: "CERT_HAS_EXPIRED" }, { valid_to: "Dec 20 00:00:00 2026 GMT" })).notice.title, "The certificate has expired");
  const wrong = await check({ problem: "ERR_TLS_CERT_ALTNAME_INVALID" }, { valid_to: "Dec 20 00:00:00 2026 GMT" });
  assert.deepEqual([wrong.notice.level, wrong.notice.title], ["danger", "The certificate is for another name"]);
  assert.match(wrong.remarks!.join(), /also expired/);
  assert.match((await check({ problem: "SOMETHING_NEW" })).notice.reasons![0], /SOMETHING_NEW/);
});

test("points out an old protocol and a short key, and reads other keys", async () => {
  const report = await check({ protocol: "TLSv1.2", speaks: null }, { bits: 1024 });
  assert.equal(report.remarks!.length, 3);
  const curve = await check({}, { bits: 256, asn1Curve: "prime256v1" });
  assert.equal(curve.rows!.find(({ label }) => label === "Key")!.value, "ECDSA prime256v1");
  assert.deepEqual(curve.remarks, []);
});

test("tries a dropped connection twice, and explains old encryption", async () => {
  let calls = 0;
  const failing = (code: string) => async () => {
    calls++;
    throw new ToolError(502, code, "");
  };
  await assert.rejects(checkCertificate("a.test", failing("site_unreachable")), { code: "site_unreachable" });
  assert.equal(calls, 2);
  await assert.rejects(checkCertificate("a.test", failing("tls_failed")), /too old/);
  assert.equal(calls, 3);
});
