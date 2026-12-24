import assert from "node:assert/strict";
import { test } from "node:test";
import { judgeScan } from "./judge";
import type { ScanReport } from "./types";

const base = { asked: "https://a.test/", checkedAt: "", reportUrl: "" };
const level = (report: Partial<ScanReport> = {}) =>
  judgeScan({ ...base, status: "done", report: { url: "https://a.test/", title: null, status: "200", server: null, ip: null, country: null, malicious: false, score: 0, brands: [], categories: [], screenshotUrl: null, ...report } }).level;

test("judges a scan", () => {
  assert.equal(level({ malicious: true, score: 100 }), "danger");
  assert.equal(level({ brands: ["demo-bank"] }), "caution");
  assert.equal(level({ score: 10 }), "caution");
  assert.equal(level({ score: -20 }), "safe");
  assert.equal(level(), "safe");
});
test("an unfinished scan is no result", () => assert.equal(judgeScan({ ...base, status: "slow" }).level, "failed"));
