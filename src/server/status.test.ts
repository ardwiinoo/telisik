import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { inArray } from "drizzle-orm";
import { closeDb, db } from "@/db";
import { migrateForTests } from "@/db/migrate-for-tests";
import { serviceStatus } from "@/db/schema";
import { SERVICES } from "@/lib/services";
import { ToolError } from "@/lib/tool-error";
import { checkServices, PROBES } from "./probes";
import { judge, readStatuses, saveStatus } from "./status";

// Needs a real Postgres (`pnpm db:up`). The statuses it removes come back with the next checks.
const USED = ["wayback", "ripestat", "crt-sh", "internetdb"];
const clear = () => db().delete(serviceStatus).where(inArray(serviceStatus.service, USED));
const statusOf = async (id: string) => (await readStatuses()).find((state) => state.id === id)!;
const until = async (check: () => Promise<boolean>) => {
  for (let i = 0; i < 100 && !(await check()); i++) await new Promise((resolve) => setTimeout(resolve, 20));
};

before(async () => {
  await migrateForTests();
  await clear();
});
after(async () => {
  await clear();
  await closeDb();
});

test("judges an answer", () => {
  assert.equal(judge(200), "up");
  assert.equal(judge(4_000), "slow");
  assert.equal(judge(200, new ToolError(503, "upstream_rate_limited", "")), "slow");
  assert.equal(judge(200, new ToolError(502, "upstream_too_large", "")), "up");
  assert.equal(judge(200, new ToolError(504, "upstream_timeout", "")), "down");
  assert.equal(judge(200, new Error("offline")), "down");
});

test("old checks do not count", async () => {
  assert.equal((await statusOf("wayback")).status, "unknown");
  await saveStatus("wayback", "up", 12);
  assert.deepEqual([(await statusOf("wayback")).status, (await statusOf("wayback")).latencyMs], ["up", 12]);
  await saveStatus("wayback", "up", 12, new Date(Date.now() - 16 * 60_000));
  const old = await statusOf("wayback");
  assert.deepEqual([old.status, old.latencyMs], ["unknown", null]);
  assert.ok(old.checkedAt);
});

test("one failure does not affect the others, and recent checks are not repeated", async () => {
  let calls = 0;
  let failures = 0;
  const probes = { ripestat: async () => void calls++, "crt-sh": async () => (failures++, Promise.reject(new Error("offline"))) };
  await checkServices(probes, 1);
  await until(async () => (await statusOf("crt-sh")).status !== "unknown" && (await statusOf("ripestat")).status !== "unknown");
  assert.deepEqual([(await statusOf("ripestat")).status, (await statusOf("crt-sh")).status], ["up", "down"]);
  await checkServices(probes, 1);
  assert.deepEqual([calls, failures], [1, 2]);
});

test("a second try counts, but not after a rate limit", async () => {
  let tries = 0;
  let limited = 0;
  await clear();
  await checkServices({
    internetdb: async () => (++tries === 1 ? Promise.reject(new Error("hiccup")) : undefined),
    "crt-sh": async () => (limited++, Promise.reject(new ToolError(503, "upstream_rate_limited", ""))),
  }, 1);
  await until(async () => (await statusOf("crt-sh")).status !== "unknown" && (await statusOf("internetdb")).status !== "unknown");
  assert.deepEqual([(await statusOf("internetdb")).status, (await statusOf("crt-sh")).status, limited], ["up", "slow", 1]);
});

test("exactly the services without a quota are checked", () => {
  assert.deepEqual(Object.keys(PROBES).sort(), SERVICES.filter(({ hasQuota }) => !hasQuota).map(({ id }) => id as string).sort());
});
