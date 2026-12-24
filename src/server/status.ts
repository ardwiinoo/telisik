import { sql } from "drizzle-orm";
import { db } from "@/db";
import { serviceStatus } from "@/db/schema";
import { SERVICES, type ServiceId, type ServiceState } from "@/lib/services";
import { ToolError } from "@/lib/tool-error";
import { notConfigured } from "./api-keys";

const SLOW_MS = 3_000;
const MINUTE_MS = 60_000;
/** Older checks say nothing about now. Regular ones come every five minutes. */
const MAX_AGE_MS = 15 * MINUTE_MS;
const MAX_AGE_WITH_QUOTA_MS = 24 * 60 * MINUTE_MS;

export type Outcome = "up" | "slow" | "down";

export function judge(latencyMs: number, error?: unknown): Outcome {
  const code = error instanceof ToolError ? error.code : null;
  if (code === "upstream_rate_limited") return "slow";
  // An answer that is too large for us is still an answer.
  if (error && code !== "upstream_too_large") return "down";
  return latencyMs > SLOW_MS ? "slow" : "up";
}

/** Runs a request to a service and remembers how it went. Remembering never delays or fails the request. */
export async function track<Result>(service: ServiceId, run: () => Promise<Result>): Promise<Result> {
  const start = performance.now();
  const keep = (error?: unknown) => {
    const latencyMs = Math.round(performance.now() - start);
    void saveStatus(service, judge(latencyMs, error), latencyMs).catch(() => console.error("[status] could not be written"));
  };
  try {
    const result = await run();
    keep();
    return result;
  } catch (error) {
    keep(error);
    throw error;
  }
}

export async function saveStatus(service: ServiceId, status: Outcome, latencyMs: number, checkedAt = new Date()) {
  const row = { status, latencyMs, checkedAt };
  await db().insert(serviceStatus).values({ service, ...row }).onConflictDoUpdate({ target: serviceStatus.service, set: row });
}

export async function readStatuses(now = Date.now()): Promise<ServiceState[]> {
  const rows = new Map((await db().select().from(serviceStatus)).map((row) => [row.service, row]));
  const missing = notConfigured().map(({ slug }) => slug as string);
  return SERVICES.map(({ id, hasQuota, tools }) => {
    if (tools.some((slug) => missing.includes(slug))) return { id, status: "not-configured", latencyMs: null, checkedAt: null };
    const row = rows.get(id);
    if (!row || now - row.checkedAt.getTime() > (hasQuota ? MAX_AGE_WITH_QUOTA_MS : MAX_AGE_MS)) return { id, status: "unknown", latencyMs: null, checkedAt: row?.checkedAt.toISOString() ?? null };
    return { id, status: row.status, latencyMs: row.latencyMs, checkedAt: row.checkedAt.toISOString() };
  });
}

/** Services checked in the last few minutes, by this or another copy of the app. */
export async function recentlyChecked(minutes: number): Promise<string[]> {
  const rows = await db()
    .select({ service: serviceStatus.service })
    .from(serviceStatus)
    .where(sql`${serviceStatus.checkedAt} > now() - ${minutes} * interval '1 minute'`);
  return rows.map(({ service }) => service);
}
