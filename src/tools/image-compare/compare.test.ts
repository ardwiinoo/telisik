import assert from "node:assert/strict";
import { test } from "node:test";
import { differenceOf, fingerprint, judge, similarity, type Pixels } from "./compare";

function draw(width: number, height: number, valueAt: (x: number, y: number) => number): Pixels {
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let i = 0; i < width * height; i++) data.fill(valueAt(i % width, Math.floor(i / width)), i * 4, i * 4 + 3);
  return { data, width, height };
}
const wave = (x: number, y: number) => 128 + 100 * Math.sin(x / 2 + y);
const base = draw(20, 20, wave);
const verdict = (other: Pixels, { isSameFile = false, isSameSize = true, alike = 1 } = {}) => judge({ isSameFile, isSameSize, difference: differenceOf(base, other), alike }).title;

test("tells equal pictures from equal files", () => {
  assert.equal(verdict(base, { isSameFile: true }), "The same file");
  assert.equal(verdict(draw(20, 20, wave)), "The same picture in another file");
  assert.equal(verdict(draw(20, 20, wave), { isSameSize: false }), "The same picture, saved again");
});

test("ignores the noise of saving again", () => assert.equal(verdict(draw(20, 20, (x, y) => wave(x, y) + ((x + y) % 3) * 5)), "The same picture, saved again"));

test("finds and marks a changed part", () => {
  const edited = draw(20, 20, (x, y) => (x < 5 && y < 4 ? 255 - wave(x, y) + 60 : wave(x, y)));
  const { changed, map } = differenceOf(base, edited);
  assert.ok(changed > 0.02 && changed <= 0.05, String(changed));
  assert.equal(map[(19 * 20 + 19) * 4 + 1], map[(19 * 20 + 19) * 4]);
  assert.equal(verdict(edited), "The same picture with differences");
});

test("a change in transparency counts", () => {
  const clear = draw(20, 20, wave);
  clear.data[3] = 0;
  assert.equal(differenceOf(base, clear).isExact, false);
});

test("the fingerprint survives brightness and tells other pictures apart", () => {
  const small = draw(9, 8, (x, y) => 100 + 60 * Math.sin(x * 2 + y * 3));
  assert.ok(similarity(fingerprint(small), fingerprint(draw(9, 8, (x, y) => 130 + 50 * Math.sin(x * 2 + y * 3)))) > 0.95);
  assert.ok(similarity(fingerprint(small), fingerprint(draw(9, 8, (x, y) => 100 + 60 * Math.sin(x * 5 - y)))) < 0.8);
  assert.equal(verdict(draw(20, 20, (x) => x * 12), { alike: 0.5 }), "Different pictures");
});
