import assert from "node:assert/strict";
import { after, before, beforeEach, mock, test } from "node:test";
import { eq, sql } from "drizzle-orm";
import { closeDb, db } from "@/db";
import { migrateForTests } from "@/db/migrate-for-tests";
import { cache } from "@/db/schema";
import { cached, deleteExpiredCache } from "./cache";

// Needs a real Postgres (`pnpm db:up`). Rows are namespaced so dev data is left alone.
const TOOL = "test:cache";
const clear = () => db().delete(cache).where(eq(cache.tool, TOOL));
const expire = () => db().update(cache).set({ expiresAt: sql`now() - interval '1 second'` }).where(eq(cache.tool, TOOL));
const lookup = () => {
  let count = 0;
  return mock.fn(async () => ({ count: ++count }));
};

before(migrateForTests);
beforeEach(clear);
after(async () => {
  await clear();
  await closeDb();
});

test("reuses a result until it expires", async () => {
  const run = lookup();
  assert.deepEqual(await cached(TOOL, "a", 60, run), { count: 1 });
  assert.deepEqual(await cached(TOOL, "a", 60, run), { count: 1 });
  assert.deepEqual(await cached(TOOL, "b", 60, run), { count: 2 });
  await expire();
  assert.deepEqual(await cached(TOOL, "a", 60, run), { count: 3 });
  assert.deepEqual(await cached(TOOL, "a", 60, run), { count: 3 });
});

test("does not keep failures", async () => {
  await assert.rejects(cached(TOOL, "a", 60, () => Promise.reject(new Error("down"))));
  assert.deepEqual(await cached(TOOL, "a", 60, async () => "ok"), "ok");
});

test("keeps the input out of the key and lets the result decide its lifetime", async () => {
  await cached(TOOL, "secret-example.com", ({ count }) => count * 100, lookup());
  const [row] = await db()
    .select({ hash: cache.inputHash, left: sql<number>`extract(epoch from ${cache.expiresAt} - now())::int` })
    .from(cache)
    .where(eq(cache.tool, TOOL));
  assert.match(row.hash, /^[0-9a-f]{64}$/);
  assert.ok(row.left > 90 && row.left <= 100);
});

test("still answers when a result cannot be stored", async () => {
  const error = mock.method(console, "error", () => {});
  // Postgres refuses this character in JSON.
  assert.equal(await cached(TOOL, "a", 60, async () => "\u0000"), "\u0000");
  assert.equal(error.mock.callCount(), 1);
  error.mock.restore();
});

test("cleanup removes expired rows only", async () => {
  await cached(TOOL, "old", 60, lookup());
  await expire();
  await cached(TOOL, "new", 60, lookup());
  await deleteExpiredCache();
  assert.equal((await db().select().from(cache).where(eq(cache.tool, TOOL))).length, 1);
});
