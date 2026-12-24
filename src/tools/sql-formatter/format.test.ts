import assert from "node:assert/strict";
import { test } from "node:test";
import { formatSql, type Dialect } from "./format";

const run = (text: string, dialect: Dialect = "sql") => formatSql(text, dialect).values![0].value;

test("puts every part on its own line and keeps values", () => {
  assert.equal(run("select id, name from users where name = 'select  from' and id > 5"), "SELECT\n  id,\n  name\nFROM\n  users\nWHERE\n  name = 'select  from'\n  AND id > 5");
});

test("reads what is special to each dialect", () => {
  const samples: [Dialect, string, string][] = [["postgresql", "select a::int, $1 from t", "a::int"], ["mysql", "select `a` from t", "`a`"], ["sqlite", "select [a] from t", "[a]"], ["transactsql", "select top 5 [a b] from t", "[a b]"], ["plsql", "select :x from dual", ":x"]];
  for (const [dialect, text, expected] of samples) assert.ok(run(text, dialect).includes(expected), `${dialect}: ${run(text, dialect)}`);
});

test("says where it cannot read", () => {
  assert.throws(() => run("select [a b] from t"), { message: /line 1, column \d+.*choose the database/ });
  assert.throws(() => run("  "), /Enter some SQL/);
});
