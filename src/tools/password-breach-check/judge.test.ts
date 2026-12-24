import assert from "node:assert/strict";
import { test } from "node:test";
import { judgeCount } from "./judge";

test("one leak is enough", () => {
  assert.deepEqual([0, 1, 52_000].map((count) => judgeCount(count).level), ["safe", "danger", "danger"]);
  assert.equal(judgeCount(1).title, "Seen 1 time in known breaches");
  assert.match(judgeCount(0).advice!, /does not make it a strong password/);
});
