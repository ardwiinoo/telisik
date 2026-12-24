import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from ".";

/** Test files run at the same time, so they take turns to migrate. */
export const migrateForTests = () =>
  db().transaction(async (lock) => {
    await lock.execute(sql`select pg_advisory_xact_lock(7355608)`);
    await migrate(db(), { migrationsFolder: "drizzle" });
  });
