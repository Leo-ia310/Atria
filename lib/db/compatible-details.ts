import { getTableColumns, sql } from "drizzle-orm";
import type { Tx } from "./index";
import { ventaDetalle, compraDetalle } from "./schema";

/** Keep legacy writes working before optional unit columns have been migrated. */
export async function insertCompatibleDetails(
  tx: Tx,
  table: typeof ventaDetalle | typeof compraDetalle,
  rows: Array<Record<string, unknown>>,
) {
  if (!rows.length) return;
  const definitions = getTableColumns(table);
  for (const row of rows)
    for (const key of Object.keys(row))
      if (!Object.hasOwn(definitions, key))
        throw Error("Columna de detalle no reconocida.");
  const columns = Object.entries(definitions).filter(([key]) =>
    rows.some((row) => row[key] !== undefined),
  );
  const values = rows.map(
    (row) =>
      sql`(${sql.join(
        columns.map(([key, column]) =>
          row[key] === undefined
            ? sql`default`
            : sql`${sql.param(row[key], column)}`,
        ),
        sql`, `,
      )})`,
  );
  await tx.execute(
    sql`insert into ${table} (${sql.join(
      columns.map(([, column]) => sql.identifier(column.name)),
      sql`, `,
    )}) values ${sql.join(values, sql`, `)}`,
  );
}
