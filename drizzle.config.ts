import { defineConfig } from "drizzle-kit";

// `drizzle-kit generate` works offline from schema.ts.
// Migrations are applied when the server starts (src/instrumentation.ts).
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  strict: true,
});
