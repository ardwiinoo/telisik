import { sql } from "drizzle-orm";
import { db } from "@/db";

export const dynamic = "force-dynamic";

const TIMEOUT_MS = 2_000;

/** Decides whether a release is kept or rolled back. Deliberately gives no details. */
export async function GET() {
  let timer: NodeJS.Timeout | undefined;
  let ok = true;
  try {
    await Promise.race([
      db().execute(sql`select 1`),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS);
      }),
    ]);
  } catch {
    ok = false;
  } finally {
    clearTimeout(timer);
  }
  return Response.json({ ok }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
