import assert from "node:assert/strict";
import { test } from "node:test";
import { errorLevels } from "./levels";

test("brightens the difference, in both directions, and stays opaque", () => {
  assert.deepEqual([...errorLevels(Uint8ClampedArray.of(100, 50, 0, 0), Uint8ClampedArray.of(97, 55, 200, 255), 10)], [30, 50, 255, 255]);
});
