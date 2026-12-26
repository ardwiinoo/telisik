import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { eq, like, or } from "drizzle-orm";
import { closeDb, db } from "@/db";
import { migrateForTests } from "@/db/migrate-for-tests";
import { cache, rateLimits } from "@/db/schema";
import { ToolError } from "@/lib/tool-error";
import { searchUsername } from "@/server/username-search";
import { POST as askTiktok } from "@/app/api/tools/social-account-checker/tiktok/route";
import { PROFILES, readHeight, tiktokFrame } from "./profiles";
import { SOCIAL_SITES } from "./sites";
import { canEmbed } from "./tiktok";

// Needs a real Postgres (`pnpm db:up`). Never reaches a site.
const SLUG = "telisik-test-social";
const clear = async () => {
  await db().delete(rateLimits).where(or(like(rateLimits.tool, `${SLUG}%`)));
  await db().delete(cache).where(eq(cache.tool, SLUG));
};
before(async () => {
  await migrateForTests();
  await clear();
});
after(async () => {
  await clear();
  await closeDb();
});

const request = (username: string) => new Request("http://localhost/api", { method: "POST", headers: { "x-forwarded-for": "192.0.2.78" }, body: JSON.stringify({ username }) });
const answers = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;

test("keeps nothing and asks again every time", async () => {
  let asked: string[] = [];
  const search = async (_: unknown, username: string) => (asked.push(username), { found: [], unknown: [] });
  for (let i = 0; i < 2; i++) {
    const response = await searchUsername(request("@budi_s"), { slug: SLUG, sites: SOCIAL_SITES, keep: false }, search);
    assert.equal(await response.text(), `{"total":${SOCIAL_SITES.length}}\n`);
  }
  assert.deepEqual(asked, ["budi_s", "budi_s"]);
  assert.equal((await db().select().from(cache).where(eq(cache.tool, SLUG))).length, 0);

  asked = [];
  for (const wrong of ["budi santoso", "budi/../x", "@", "", "a".repeat(31), "budi?x=1"]) assert.equal((await searchUsername(request(wrong), { slug: SLUG, sites: SOCIAL_SITES, keep: false }, search)).status, 400, wrong);
  assert.equal((await askTiktok(request("budi/../x"))).status, 400);
  assert.deepEqual(asked, []);
});

test("asks social platforms only", () => {
  const names = SOCIAL_SITES.map(({ name }) => name);
  for (const name of ["Instagram", "TikTok", "X", "YouTube", "Threads"]) assert.ok(names.includes(name), name);
  for (const name of ["GitHub", "PayPal.Me", "Steam"]) assert.ok(!names.includes(name), name);
});

test("TikTok decides whether a profile can be shown", async () => {
  const profile = { title: "Budi's Creator Profile", author_name: "Budi", embed_type: "profile" };
  let asked = "";
  assert.equal(await canEmbed("budi.s", (async (url: string) => ((asked = url), Response.json(profile))) as typeof fetch), true);
  assert.equal(asked, "https://www.tiktok.com/oembed?url=https%3A%2F%2Fwww.tiktok.com%2F%40budi.s");
  assert.equal(await canEmbed("budi", answers(400, { message: "Something went wrong", code: 400 })), false);
  assert.equal(await canEmbed("budi", answers(200, { ...profile, embed_type: "video" })), false);
  // A TikTok that is down is an error, not a "no".
  for (const status of [403, 429, 500]) await assert.rejects(canEmbed("budi", answers(status, {})), ToolError);
});

test("reads only the height from TikTok's messages", () => {
  assert.equal(readHeight('{"signalSource":"__tt_embed__v1","height":388}'), 388);
  assert.equal(readHeight('{"height":99999}'), 1_200);
  for (const other of ["[tea-sdk]ready", '{"height":1}', '{"height":"388"}', "{", "{}", null, { height: 388 }, undefined]) assert.equal(readHeight(other), null);
});

test("addresses of the profiles", () => {
  assert.deepEqual(Object.values(PROFILES).map(({ page }) => page("budi.s")), ["https://www.tiktok.com/@budi.s", "https://www.instagram.com/budi.s/", "https://www.facebook.com/budi.s"]);
  assert.ok(tiktokFrame("budi.s").startsWith("https://www.tiktok.com/embed/@budi.s?"));
});
