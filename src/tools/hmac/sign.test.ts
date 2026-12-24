import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { InputError } from "@/lib/text-tool";
import { signText } from "./sign";

test("matches RFC 4231, test case 2", async () => {
  const { values } = await signText("what do ya want for nothing?", { mode: "SHA-256", extra: "Jefe" });
  assert.equal(values![0].value, "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843");
});

test("matches Node for every algorithm, also with a long key", async () => {
  for (const mode of ["SHA-1", "SHA-256", "SHA-384", "SHA-512"])
    for (const extra of ["kunci", "k".repeat(300)]) {
      const { values } = await signText("héllo", { mode, extra });
      const expected = createHmac(mode.replace("-", ""), extra).update("héllo");
      assert.equal(Buffer.from(values![1].value, "base64").toString("hex"), values![0].value);
      assert.equal(values![0].value, expected.digest("hex"));
    }
});

test("asks for a key", async () => {
  await assert.rejects(signText("text", { mode: "SHA-256", extra: "" }), InputError);
});
