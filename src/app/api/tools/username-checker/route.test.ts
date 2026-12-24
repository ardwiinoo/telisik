import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { and, eq, like } from "drizzle-orm";
import { closeDb, db } from "@/db";
import { migrateForTests } from "@/db/migrate-for-tests";
import { rateLimits } from "@/db/schema";
import { cached } from "@/server/cache";
import { hashIp } from "@/server/client-ip";
import { readEnv } from "@/server/env";
import { consumeRateLimit } from "@/server/rate-limit";
import data from "@/tools/username-checker/sites.json";
import { POST } from "./route";

// Needs a real Postgres (`pnpm db:up`). Never reaches a site: every search here is kept or refused.
const IP = "192.0.2.77";
const KEPT = "telisik-test-kept";
const visitor = () => hashIp(IP, readEnv().IP_HASH_SALT);
const clear = () => db().delete(rateLimits).where(and(eq(rateLimits.ipHash, visitor()), like(rateLimits.tool, "username-checker%")));
const useUp = () => Promise.all(Array.from({ length: 10 }, () => consumeRateLimit(visitor(), "username-checker:search", { max: 10, windowSeconds: 600 })));
const search = (username: string) =>
  POST(new Request("http://localhost/api", { method: "POST", headers: { "x-forwarded-for": IP }, body: JSON.stringify({ username }) }));

before(async () => {
  await migrateForTests();
  await cached("username-checker", `${data.sites.length} ${KEPT}`, 60, async () => ({ found: [data.sites[0].name], unknown: [] }));
});
beforeEach(clear);
after(async () => {
  await clear();
  await closeDb();
});

test("refuses new searches over the limit, but still shows recent results", async () => {
  await useUp();
  // More refusals than may run together: each has to give its place back.
  for (let i = 0; i < 3; i++) assert.equal((await search("telisik-test-new")).status, 429);

  const response = await search(KEPT);
  assert.equal(response.status, 200);
  const lines = (await response.text()).trim().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(lines[0], { total: data.sites.length });
  assert.equal(lines.length, data.sites.length + 1);
  assert.equal(lines.filter((line) => line.status === "found").length, 1);
});

test("recent results do not count as searches", async () => {
  for (let i = 0; i < 12; i++) await (await search(KEPT)).text();
  const rows = await db().select().from(rateLimits).where(eq(rateLimits.ipHash, visitor()));
  assert.deepEqual(rows.map(({ tool, count }) => [tool, count]), [["username-checker", 12]]);
});
