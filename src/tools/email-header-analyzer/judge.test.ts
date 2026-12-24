import assert from "node:assert/strict";
import { test } from "node:test";
import { analyzeHeaders } from "./analyze";
import { EXAMPLE_HEADERS } from "./example";
import { judgeHeaders } from "./judge";

const judge = (results: string, extra = "") => judgeHeaders(analyzeHeaders(`From: a@shop.example\n${extra}Authentication-Results: mx.example; ${results}`)!);

test("a failed sender check is a high risk", () => {
  assert.equal(judgeHeaders(analyzeHeaders(EXAMPLE_HEADERS)!).level, "danger");
  assert.equal(judge("spf=pass; dkim=pass; dmarc=fail").level, "danger");
  assert.equal(judge("spf=fail").level, "danger");
});
test("forwarded mail that DMARC accepts needs a look", () => assert.equal(judge("spf=softfail; dkim=pass; dmarc=pass").level, "caution"));
test("a missing check or another address is not without signs", () => {
  assert.equal(judge("spf=pass; dkim=pass").level, "caution");
  assert.match(judge("spf=pass; dkim=pass").reasons[0], /DMARC/);
  assert.equal(judge("dkim=temperror; spf=pass; dmarc=pass").level, "caution");
  assert.equal(judgeHeaders(analyzeHeaders("From: a@shop.example")!).level, "caution");
  assert.equal(judge("spf=pass; dkim=pass; dmarc=pass", "Reply-To: b@other.example\n").level, "caution");
});
test("all passed", () => assert.equal(judge("spf=pass; dkim=pass; dmarc=pass").level, "safe"));
