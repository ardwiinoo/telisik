import assert from "node:assert/strict";
import { test } from "node:test";
import { analyzeHeaders, decodeWords } from "./analyze";
import { EXAMPLE_HEADERS } from "./example";

const analyze = (text: string) => {
  const result = analyzeHeaders(text);
  assert.ok(result);
  return result;
};

test("decodes words and unfolds headers", () => {
  const { summary } = analyze("Subject: =?UTF-8?B?SGFsbw==?=\r\nFrom: Shop\r\n\t<cs@shop.example>\r\n\r\nSubject: body");
  assert.deepEqual(summary, [
    { label: "From", value: "Shop <cs@shop.example>" },
    { label: "Subject", value: "Halo" },
  ]);
});

test("decodes a character split over two words, quoted-printable and mixed text", () => {
  assert.equal(decodeWords("=?utf-8?B?w6k=?= x"), "é x");
  assert.equal(decodeWords("=?utf-8?Q?=C3?= =?utf-8?Q?=A9_ok?="), "é ok");
  assert.equal(decodeWords("=?iso-8859-1?Q?caf=E9?="), "café");
  assert.equal(decodeWords("=?no-such-charset?Q?abc?="), "=?no-such-charset?Q?abc?=");
});

test("rejects text that is not headers", () => {
  assert.equal(analyzeHeaders("Hello there,\nhow are you?"), null);
  assert.equal(analyzeHeaders(""), null);
});

test("trusts only the topmost authentication result", () => {
  const { authentication, warnings } = analyze(
    [
      "Authentication-Results: mx.mine.example; spf=pass (ok; really) smtp.mailfrom=a.example; dmarc=fail",
      "Authentication-Results: mx.fake.example; spf=pass; dkim=pass; dmarc=pass",
    ].join("\n"),
  );
  assert.equal(authentication.reportedBy, "mx.mine.example");
  assert.deepEqual(authentication.results, { spf: "pass", dkim: null, dmarc: "fail" });
  assert.equal(warnings.length, 1);
});

test("reads results without a server name, and one passing DKIM is enough", () => {
  const { authentication } = analyze("Authentication-Results: dkim=fail; dkim=pass; dkim=neutral; spf=none");
  assert.deepEqual(authentication, { reportedBy: null, results: { spf: "none", dkim: "pass", dmarc: null } });
});

test("warns about other domains, not about subdomains", () => {
  const warn = (extra: string) => analyze(`From: "x <cs@fake.example>" <cs@bank.example>\n${extra}`).warnings;
  assert.match(warn("Reply-To: cs@other.example")[0], /other\.example, not to bank\.example/);
  assert.equal(warn("Return-Path: <bounce@mail.bank.example>").length, 0);
  assert.equal(warn("Return-Path: <bounce@notbank.example>").length, 1);
  assert.equal(warn("Return-Path: <>").length, 0);
});

test("orders the route from oldest to newest with delays", () => {
  const { route } = analyze(
    [
      "Received: by c.example; Thu, 24 Dec 2026 10:00:05 +0700 (WIB)",
      "Received: from odd.example by c.example",
      "Received: from a.example (a.example [192.0.2.1]) by b.example with ESMTPS; Thu, 24 Dec 2026 03:00:00 +0000",
    ].join("\n"),
  );
  assert.deepEqual(route, [
    { from: "a.example", by: "b.example", time: "2026-12-24T03:00:00.000Z", delaySeconds: null },
    { from: "odd.example", by: "c.example", time: null, delaySeconds: null },
    { from: null, by: "c.example", time: "2026-12-24T03:00:05.000Z", delaySeconds: 5 },
  ]);
});

test("the example shows warning signs", () => assert.equal(analyze(EXAMPLE_HEADERS).warnings.length, 4));
