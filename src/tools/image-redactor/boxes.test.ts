import assert from "node:assert/strict";
import { test } from "node:test";
import { between, middle, moved, resized, whole } from "./boxes";

const size = { width: 200, height: 100 };

test("draws in any direction and stays inside", () => {
  assert.deepEqual(between({ x: 50, y: 60 }, { x: 10, y: 20 }, size), { x: 10, y: 20, width: 40, height: 40 });
  assert.deepEqual(between({ x: 150, y: 50 }, { x: 900, y: -40 }, size), { x: 150, y: 0, width: 50, height: 50 });
});

test("moves and sizes within the image", () => {
  const box = { x: 10, y: 10, width: 50, height: 20 };
  assert.deepEqual(moved(box, -40, 500, size), { ...box, x: 0, y: 80 });
  assert.deepEqual(resized(box, 500, -500, size), { ...box, width: 190, height: 4 });
  const start = middle(size);
  assert.deepEqual(moved(start, 0, 0, size), start);
});

test("rounds outwards", () => assert.deepEqual(whole({ x: 1.6, y: 2.2, width: 3.1, height: 1 }), { x: 1, y: 2, width: 4, height: 2 }));
