import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeSite } from "@/server/fake-site";
import { checkSecurityTxt, parseSecurityTxt } from "./security-txt";

const NOW = Date.parse("2026-12-24T00:00:00Z");
const PLACE = "https://a.test/.well-known/security.txt";
const check = (body: string, headers: Record<string, string> = { "content-type": "text/plain; charset=utf-8" }) => checkSecurityTxt("a.test", fakeSite({ [PLACE]: { body, headers }, "https://a.test/security.txt": { status: 404 } }), NOW);
const GOOD = "# Hello\nContact: mailto:security@a.test\nExpires: 2027-06-30T00:00:00Z\n";

test("accepts a file with the required fields", async () => {
  const report = await check(GOOD);
  assert.equal(report.notice.title, "The security.txt is in order");
  assert.deepEqual(report.remarks, []);
  assert.deepEqual(report.lists![0].items.map(({ tag }) => tag), ["Contact", "Expires"]);
});

test("an expired file must not be used", async () => {
  assert.equal((await check(GOOD.replace("2027", "2025"))).notice.title, "The file expired on 30 Jun 2025");
  assert.match((await check(GOOD.replace("2027-06-30", "2027-01-02"))).remarks!.join(), /expires in 9 days/);
  const far = await check(GOOD.replace("2027", "2029"));
  assert.equal(far.notice.tone, "accent");
  assert.match(far.remarks!.join(), /more than a year/);
});

test("lists mistakes", async () => {
  const report = await check(`Contact: security@a.test\nCanonical: https://b.test/.well-known/security.txt`, { "content-type": "text/html" });
  assert.equal(report.notice.title, "There is a security.txt, with 4 mistakes");
});

test("reads a signed file without its signature", () => {
  const { fields, signed } = parseSecurityTxt(`-----BEGIN PGP SIGNED MESSAGE-----\nHash: SHA256\n\n${GOOD}-----BEGIN PGP SIGNATURE-----\nVersion: x\n`);
  assert.equal(signed, true);
  assert.deepEqual(fields.map(({ key }) => key), ["contact", "expires"]);
});

test("a web page or an old address is not the file", async () => {
  assert.equal((await check("<html><p>Contact: us</p></html>")).notice.title, "No security.txt");
  const old = await checkSecurityTxt("a.test", fakeSite({ [PLACE]: { status: 404 }, "https://a.test/security.txt": { body: GOOD, headers: { "content-type": "text/plain" } } }), NOW);
  assert.match(old.remarks!.join(), /old address/);
  await assert.rejects(checkSecurityTxt("a.test", fakeSite({})), { code: "host_not_found" });
});
