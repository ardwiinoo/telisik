import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeZip } from "./fake-zip";
import { FileError } from "./file-error";
import { MAX_PART_BYTES, readZip } from "./zip";

const read = async (bytes: Uint8Array, name: string) => new TextDecoder().decode(await readZip(bytes)!.get(name)!.read());

test("reads compressed and stored parts", async () => {
  for (const store of [false, true]) {
    const zip = fakeZip({ "a.txt": "halo", "map/é.txt": "dunia ".repeat(1_000) }, { store });
    assert.deepEqual([...readZip(zip)!.keys()], ["a.txt", "map/é.txt"]);
    assert.equal(await read(zip, "a.txt"), "halo");
    assert.equal(await read(zip, "map/é.txt"), "dunia ".repeat(1_000));
  }
});

test("finds the directory behind a comment", async () => {
  const zip = fakeZip({ "a.txt": "halo" });
  assert.equal(await read(new Uint8Array([...zip, ...new Array(300).fill(65)]), "a.txt"), "halo");
});

test("other files are no archive", () => {
  assert.equal(readZip(new TextEncoder().encode("%PDF-1.7 and more text than 22 bytes")), null);
  assert.equal(readZip(new Uint8Array(3)), null);
});

test("stops when a part unpacks to more than the limit", async () => {
  const bomb = fakeZip({ "zeros.bin": new Uint8Array(MAX_PART_BYTES + 1) });
  assert.ok(bomb.length < 100_000);
  await assert.rejects(readZip(bomb)!.get("zeros.bin")!.read(), /too large/);
});

test("explains damaged and protected archives", async () => {
  const zip = fakeZip({ "a.txt": "halo ".repeat(100) });
  assert.throws(() => readZip(zip.slice(0, -30)), FileError);
  const broken = zip.slice();
  broken.fill(0xff, 35, 39);
  await assert.rejects(readZip(broken)!.get("a.txt")!.read(), FileError);
  const locked = zip.slice();
  locked[locked.length - 22 - 51 + 8] |= 1;
  assert.equal(readZip(locked)!.get("a.txt")!.isEncrypted, true);
  await assert.rejects(readZip(locked)!.get("a.txt")!.read(), /password/);
});
