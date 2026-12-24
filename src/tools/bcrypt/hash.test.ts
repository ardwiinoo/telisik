import assert from "node:assert/strict";
import { test } from "node:test";
import { checkPassword, hashPassword } from "./hash";

test("makes hashes that it can check", async () => {
  const { values, notice } = await hashPassword("rahasia é", "4");
  assert.match(values![0].value, /^\$2b\$04\$.{53}$/);
  assert.equal(notice, undefined);
  assert.equal((await checkPassword("rahasia é", values![0].value)).notice!.title, "The password matches");
  assert.equal((await checkPassword("rahasia", values![0].value)).notice!.title, "The password does not match");
  assert.match((await hashPassword("x", "")).values![0].value, /^\$2b\$10\$/);
});

test("checks hashes made elsewhere", async () => {
  // From the test vectors of OpenBSD, also in the form that PHP writes.
  for (const version of ["a", "y"]) assert.equal((await checkPassword("U*U", `$2${version}$05$CCCCCCCCCCCCCCCCCCCCC.E5YPO9kmyuRGyh0XouQYb4YMJKvyOeW`)).notice!.title, "The password matches");
});

test("warns about long passwords", async () => {
  assert.match((await hashPassword("a".repeat(80), "4")).notice!.title, /too long/);
  assert.equal((await hashPassword("a".repeat(72), "4")).notice, undefined);
});

test("explains wrong input", async () => {
  for (const cost of ["3", "15", "x", "4.5"]) await assert.rejects(hashPassword("a", cost), /from 4 to 14/);
  await assert.rejects(checkPassword("a", "$2b$10$abc"), /complete bcrypt hash/);
  await assert.rejects(checkPassword("a", `$2b$31$${"a".repeat(53)}`), /too long to check/);
});
