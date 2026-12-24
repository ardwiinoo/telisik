import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "@/db";
import { notConfigured } from "./api-keys";
import { deleteExpiredCache } from "./cache";
import { readEnv } from "./env";
import { checkServices } from "./probes";
import { deleteExpiredRateLimits } from "./rate-limit";

const CLEANUP_INTERVAL_MS = 30 * 60_000;
const CHECK_INTERVAL_MS = 5 * 60_000;

async function cleanUp() {
  try {
    await Promise.all([deleteExpiredRateLimits(), deleteExpiredCache()]);
  } catch {
    console.error("[startup] cleanup failed, retrying at the next interval");
  }
}

/** Any failure here stops the process: serving with a wrong schema is worse than not serving. */
export async function runStartupTasks() {
  try {
    readEnv();
    console.log("[startup] running migrations");
    await migrate(db(), { migrationsFolder: path.join(process.cwd(), "drizzle") });
  } catch (error) {
    const { message, cause } = error as Error & { cause?: { message?: string; code?: string } };
    console.error("[startup] failed:", message, cause?.code ?? "", cause?.message ?? "");
    process.exit(1);
  }
  for (const { slug, name } of notConfigured()) console.log(`[startup] ${slug} is not configured: ${name} is not set`);
  await cleanUp();
  setInterval(cleanUp, CLEANUP_INTERVAL_MS).unref();
  // Not awaited: a slow third party must not delay the start.
  void checkServices();
  setInterval(checkServices, CHECK_INTERVAL_MS).unref();
  console.log("[startup] ready");
}
