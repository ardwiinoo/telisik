import assert from "node:assert/strict";
import { test } from "node:test";
import { clock, frameName, spread } from "./moments";

test("spreads moments evenly", () => assert.deepEqual(spread(8, 4), [1, 3, 5, 7]));

test("writes times", () => {
  assert.deepEqual([0, 1.5, 62.0333, 3_723.45, 59.9996].map(clock), ["0:00.000", "0:01.500", "1:02.033", "1:02:03.450", "1:00.000"]);
  assert.equal(frameName("clip", 62.0333), "clip-1-02-033.png");
});
