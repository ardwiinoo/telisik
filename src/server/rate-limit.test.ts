import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { closeDb, db } from "@/db";
import { rateLimits } from "@/db/schema";
import { consumeRateLimit, deleteExpiredRateLimits } from "./rate-limit";

// Needs a real Postgres (`pnpm db:up`). Rows are namespaced so dev data is left alone.
const TOOL = "test:rate-limit";
const limit = { max: 30, windowSeconds: 60 };
const consume = (ip = "ip-a", tool = TOOL) => consumeRateLimit(ip, tool, limit);
const clear = () => db().delete(rateLimits).where(sql`${rateLimits.tool} like ${`${TOOL}%`}`);
const expire = () =>
  db()
    .update(rateLimits)
    .set({ resetAt: sql`now() - interval '1 second'` })
    .where(eq(rateLimits.tool, TOOL));

before(() => migrate(db(), { migrationsFolder: "drizzle" }));
beforeEach(clear);
after(async () => {
  await clear();
  await closeDb();
});

test("lets exactly 30 of 40 concurrent requests through", async () => {
  const results = await Promise.all(Array.from({ length: 40 }, () => consume()));
  assert.equal(results.filter((r) => r.allowed).length, 30);
  assert.ok(results.every((r) => r.retryAfterSeconds >= 1 && r.retryAfterSeconds <= 60));
});

test("counts each IP and tool separately", async () => {
  await Promise.all(Array.from({ length: 30 }, () => consume()));
  assert.equal((await consume()).allowed, false);
  assert.equal((await consume("ip-b")).allowed, true);
  assert.equal((await consume("ip-a", `${TOOL}-2`)).allowed, true);
});

test("starts a new window after the reset", async () => {
  await Promise.all(Array.from({ length: 31 }, () => consume()));
  await expire();
  assert.equal((await consume()).allowed, true);
});

test("cleanup removes expired rows only", async () => {
  await consume("ip-old");
  await expire();
  await consume("ip-new");
  await deleteExpiredRateLimits();
  const rows = await db().select().from(rateLimits).where(eq(rateLimits.tool, TOOL));
  assert.deepEqual(rows.map((r) => r.ipHash), ["ip-new"]);
});
