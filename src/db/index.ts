import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { readEnv } from "@/server/env";
import * as schema from "./schema";

type Holder = { pool?: Pool; db?: NodePgDatabase<typeof schema> };

// Kept on globalThis so hot reload in development does not keep opening pools.
const globals = globalThis as unknown as { __telisikDb?: Holder };
const holder: Holder = (globals.__telisikDb ??= {});

/** Connects on first use, so `next build` never touches the database. */
export function db() {
  if (!holder.db) {
    const env = readEnv();
    holder.pool = new Pool({
      connectionString: env.DATABASE_URL,
      max: env.DB_POOL_MAX,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 1_500,
    });
    // Without a listener, losing an idle connection would crash the process.
    holder.pool.on("error", () => console.error("[db] idle connection lost"));
    holder.db = drizzle(holder.pool, { schema });
  }
  return holder.db;
}

export async function closeDb() {
  await holder.pool?.end();
  holder.pool = undefined;
  holder.db = undefined;
}
