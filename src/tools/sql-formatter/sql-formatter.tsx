"use client";

import { textTool } from "@/components/text-tool";
import { formatSql } from "./format";

const example = "select o.id, c.name, sum(i.price * i.qty) as total from orders o join customers c on c.id = o.customer_id left join items i on i.order_id = o.id where o.created_at >= '2026-01-01' group by o.id, c.name having sum(i.price) > 0 order by total desc limit 10";

export const SqlFormatter = textTool({
  label: "SQL",
  modes: [
    { id: "sql", label: "Standard", example },
    { id: "postgresql", label: "PostgreSQL", example },
    { id: "mysql", label: "MySQL", example },
    { id: "sqlite", label: "SQLite", example },
    { id: "transactsql", label: "SQL Server", example: example.replace("select ", "select top 10 ").replace(" limit 10", "") },
    { id: "plsql", label: "Oracle", example: example.replace("limit 10", "fetch first 10 rows only") },
  ],
  modesLabel: "Database",
  maxInput: 100_000,
  about: "The SQL is only laid out. It is not run, and not checked against a database.",
  run: (text, { mode }) => formatSql(text, mode),
});
