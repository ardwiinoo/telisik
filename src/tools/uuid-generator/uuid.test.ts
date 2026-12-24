import assert from "node:assert/strict";
import { test } from "node:test";
import { makeUuid, makeUuids, readUuid } from "./uuid";

const rows = (uuid: string) => Object.fromEntries(readUuid(uuid).rows!.map(({ label, value }) => [label, value]));

test("makes valid and different UUIDs", () => {
  for (const version of [4, 7] as const) {
    const uuids = makeUuids(version, 100);
    assert.equal(new Set(uuids).size, 100);
    for (const uuid of uuids) assert.match(uuid, new RegExp(`^[0-9a-f]{8}-[0-9a-f]{4}-${version}[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`));
  }
});

test("version 7 sorts by time and gives it back", () => {
  const time = Date.UTC(2026, 11, 24, 10, 0, 0, 123);
  assert.ok(makeUuid(7, time) < makeUuid(7, time + 1));
  assert.equal(rows(makeUuid(7, time)).Created, "2026-12-24T10:00:00.123Z");
  const set = makeUuids(7, 50);
  assert.deepEqual(set, [...set].sort());
});

test("reads the examples of RFC 9562", () => {
  assert.deepEqual(rows("C232AB00-9414-11EC-B3C8-9F6BDECED846"), { Version: "1 (time and network card)", Created: "2022-02-22T19:22:22.000Z", "Network card": "9f:6b:de:ce:d8:46" });
  assert.equal(rows("1EC9414C-232A-6B00-B3C8-9F6BDECED846").Created, "2022-02-22T19:22:22.000Z");
  assert.equal(rows("017F22E2-79B0-7CC3-98C4-DC0C0C07398F").Created, "2022-02-22T19:22:22.000Z");
  assert.equal(rows("{919108f7-52d1-4320-9bac-f847db4148a8}").Version, "4 (random)");
});

test("explains special and wrong values", () => {
  assert.match(rows("00000000-0000-0000-0000-000000000000").Kind, /Nil/);
  assert.throws(() => readUuid("123"), /32 hexadecimal digits/);
});
