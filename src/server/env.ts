export type Env = {
  DATABASE_URL: string;
  IP_HASH_SALT: string;
  DB_POOL_MAX: number;
};

/** Reads and checks the runtime configuration. Errors name the variable, never its value. */
export function readEnv(source: Record<string, string | undefined> = process.env): Env {
  const problems: string[] = [];

  const databaseUrl = source.DATABASE_URL ?? "";
  if (!databaseUrl) problems.push("DATABASE_URL is not set");
  else if (!/^postgres(ql)?:\/\//.test(databaseUrl) || !URL.canParse(databaseUrl))
    problems.push("DATABASE_URL is not a postgresql:// URL");

  const salt = source.IP_HASH_SALT ?? "";
  if (!salt) problems.push("IP_HASH_SALT is not set");
  else if (salt.length < 32) problems.push("IP_HASH_SALT is shorter than 32 characters");

  const poolMax = Number(source.DB_POOL_MAX || 5);
  if (!Number.isInteger(poolMax) || poolMax < 1)
    problems.push("DB_POOL_MAX is not a positive whole number");

  if (problems.length > 0) throw new Error(`Invalid configuration: ${problems.join("; ")}`);
  return { DATABASE_URL: databaseUrl, IP_HASH_SALT: salt, DB_POOL_MAX: poolMax };
}
