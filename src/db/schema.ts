import { index, integer, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

export const rateLimits = pgTable(
  "rate_limits",
  {
    /** HMAC of the IP address. The original address is never stored. */
    ipHash: text("ip_hash").notNull(),
    tool: text("tool").notNull(),
    count: integer("count").notNull(),
    resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.ipHash, table.tool] }),
    index("rate_limits_reset_at_idx").on(table.resetAt),
  ],
);
