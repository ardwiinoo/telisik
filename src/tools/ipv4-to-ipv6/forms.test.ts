import assert from "node:assert/strict";
import { test } from "node:test";
import { convertAddress } from "./forms";

const rows = (text: string) => Object.fromEntries(convertAddress(text).rows!.map(({ label, value }) => [label, value]));

test("writes every form of an IPv4 address", () => {
  assert.deepEqual(rows("1.2.3.4"), {
    Mapped: "::ffff:1.2.3.4", "Mapped, in hex": "::ffff:102:304", "Mapped, in full": "0000:0000:0000:0000:0000:ffff:0102:0304",
    NAT64: "64:ff9b::102:304", "6to4 network": "2002:102:304::/48", "As one number": "16909060", Hexadecimal: "0x01020304", "Used for": "Public internet",
  });
});

test("finds the IPv4 address in each form", () => {
  for (const form of ["::ffff:1.2.3.4", "::ffff:102:304", "64:ff9b::102:304", "2002:102:304::1", "2001:0:4136:e378:8000:63bf:fefd:fcfb"])
    assert.equal(rows(form).IPv4, "1.2.3.4", form);
});

test("does not invent one", () => {
  assert.equal(convertAddress("2606:4700:4700::1111").notice!.title, "No IPv4 address inside");
  assert.equal(rows("2606:4700:4700::1111")["In full"], "2606:4700:4700:0000:0000:0000:0000:1111");
  assert.throws(() => convertAddress("1.2.3"), /Enter one address/);
});
