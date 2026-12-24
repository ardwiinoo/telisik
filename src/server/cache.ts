import { createHmac } from "node:crypto";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { cache } from "@/db/schema";
import { readEnv } from "./env";

const hashInput = (tool: string, input: string) =>
  createHmac("sha256", readEnv().IP_HASH_SALT).update(`cache\0${tool}\0${input}`).digest("hex");

/** Returns a recent result of a lookup, if there is one. */
export async function readCache<Result>(tool: string, input: string): Promise<Result | undefined> {
  try {
    const [row] = await db()
      .select({ result: cache.result })
      .from(cache)
      .where(and(eq(cache.tool, tool), eq(cache.inputHash, hashInput(tool, input)), gt(cache.expiresAt, sql`now()`)));
    return row?.result as Result | undefined;
  } catch {
    console.error(`[cache] ${tool} could not be read`);
  }
}

/**
 * Returns a recent result of the same lookup, or runs it and keeps the result.
 * Failures are not kept. A cache that is down only costs speed.
 */
export async function cached<Result>(
  tool: string,
  input: string,
  seconds: number | ((result: Result) => number),
  run: () => Promise<Result>,
): Promise<Result> {
  const inputHash = hashInput(tool, input);
  const kept = await readCache<Result>(tool, input);
  if (kept !== undefined) return kept;

  const result = await run();
  const lifetime = typeof seconds === "number" ? seconds : seconds(result);
  const expiresAt = sql`now() + ${lifetime} * interval '1 second'`;
  try {
    await db()
      .insert(cache)
      .values({ tool, inputHash, result, expiresAt })
      .onConflictDoUpdate({ target: [cache.tool, cache.inputHash], set: { result: sql`excluded.result`, expiresAt } });
  } catch {
    console.error(`[cache] ${tool} could not be written`);
  }
  return result;
}

export async function deleteExpiredCache() {
  await db().delete(cache).where(lt(cache.expiresAt, sql`now()`));
}
