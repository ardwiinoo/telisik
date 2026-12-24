import assert from "node:assert/strict";
import { test } from "node:test";
import { readEnv } from "./env";

const valid = {
  DATABASE_URL: "postgresql://user:hunter2@localhost:5432/db",
  IP_HASH_SALT: "s".repeat(32),
};

test("accepts valid configuration and applies the pool default", () => {
  assert.deepEqual(readEnv(valid), { ...valid, DB_POOL_MAX: 5 });
});

test("names every missing variable", () => {
  assert.throws(() => readEnv({}), /DATABASE_URL is not set.*IP_HASH_SALT is not set/);
});

test("does not reveal invalid values", () => {
  assert.throws(
    () => readEnv({ DATABASE_URL: "mysql://user:hunter2@host/db", IP_HASH_SALT: "short-secret" }),
    (error: Error) => {
      assert.match(error.message, /DATABASE_URL/);
      assert.match(error.message, /IP_HASH_SALT/);
      assert.doesNotMatch(error.message, /hunter2|short-secret/);
      return true;
    },
  );
});
