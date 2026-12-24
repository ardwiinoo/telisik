import { formatDialect, mysql, plsql, postgresql, sql, sqlite, transactsql } from "sql-formatter";
import { InputError, type TextResult } from "@/lib/text-tool";

const DIALECTS = { sql, postgresql, mysql, sqlite, transactsql, plsql };
export type Dialect = keyof typeof DIALECTS;

export function formatSql(text: string, dialect: Dialect): TextResult {
  if (!text.trim()) throw new InputError("Enter some SQL.");
  try {
    return { values: [{ label: "Formatted", value: formatDialect(text, { dialect: DIALECTS[dialect], keywordCase: "upper" }) }] };
  } catch (error) {
    const place = error instanceof Error && /line (\d+) column (\d+)/.exec(error.message);
    throw new InputError(`This SQL could not be read${place ? ` from line ${place[1]}, column ${place[2]}` : ""}. Check that part, or choose the database it was written for.`);
  }
}
