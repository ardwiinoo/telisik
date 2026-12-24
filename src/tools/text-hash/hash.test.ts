import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { toHex } from "@/lib/bytes";
import { hashText } from "./hash";
import { md5 } from "./md5";

test("MD5 matches Node's for every length around the block size", () => {
  for (let length = 0; length <= 200; length++) {
    const bytes = Uint8Array.from({ length }, (_, i) => (i * 37 + length) % 256);
    assert.equal(toHex(md5(bytes)), createHash("md5").update(bytes).digest("hex"), `length ${length}`);
  }
});

test("hashes text as UTF-8", async () => {
  for (const text of ["abc", "héllo 👋\nselamat pagi"]) {
    const { values } = await hashText(text);
    assert.deepEqual(values, [["MD5", "md5"], ["SHA-1", "sha1"], ["SHA-256", "sha256"], ["SHA-384", "sha384"], ["SHA-512", "sha512"]]
      .map(([label, name]) => ({ label, value: createHash(name).update(text).digest("hex") })));
  }
  assert.equal((await hashText("abc")).values![0].value, "900150983cd24fb0d6963f7d28e17f72");
});
