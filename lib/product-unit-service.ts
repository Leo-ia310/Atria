import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { productos, productoUnidades } from "./db/schema";
import type { TX } from "./contabilidad/helpers";
import { productUnitsAvailable } from "./product-unit-catalog";
import { currentBusinessContext } from "./business-context";
import {
  productUnitSnapshot,
  productPresentationSchema,
  type ProductUnitSnapshot,
  type ProductPresentation,
} from "./product-units";

export class ProductUnitError extends Error {
  constructor(
    message: string,
    readonly code = "UNIT_CONFLICT",
  ) {
    super(message);
  }
}
type UnitLine = {
  productoId: string;
  cantidad: number;
  costoUnitario: number;
  precioUnitario?: number;
  presentacionId?: string;
  presentacionVersion?: number;
  unidadSnapshot?: ProductUnitSnapshot;
};
/** Resolve units inside the existing attempt and transaction, never before replay recovery. */
export async function resolveProductUnitLines<T extends UnitLine>(
  tx: TX,
  empresaId: string,
  lines: T[],
  mode: "venta" | "compra",
): Promise<T[]> {
  if (!lines.some((line) => line.presentacionId || line.unidadSnapshot))
    return lines;
  if (!(await productUnitsAvailable(tx)))
    throw new ProductUnitError(
      "El servidor requiere la migración de unidades.",
      "UNSUPPORTED_CAPABILITY",
    );
  const ids = [...new Set(lines.map((line) => line.productoId))];
  const products = await tx
    .select({ id: productos.id, base: productos.unidadBaseId })
    .from(productos)
    .where(
      and(
        eq(productos.empresaId, empresaId),
        inArray(productos.id, ids),
        eq(productos.activo, true),
        isNull(productos.eliminadoEn),
      ),
    )
    .for("share");
  const wanted = lines.flatMap((line) =>
    line.presentacionId
      ? [line.presentacionId]
      : line.unidadSnapshot
        ? [line.unidadSnapshot.presentacionId]
        : [],
  );
  const rows = await tx
    .select()
    .from(productoUnidades)
    .where(
      and(
        inArray(
          productoUnidades.productoId,
          products.map((product) => product.id),
        ),
        inArray(productoUnidades.id, wanted),
      ),
    )
    .for("share");
  const trusted = currentBusinessContext()?.acceptedUnitSnapshots;
  const result = await Promise.all(
    lines.map(async (line, index) => {
      const id = line.presentacionId ?? line.unidadSnapshot?.presentacionId;
      if (!id) return line;
      const product = products.find((row) => row.id === line.productoId);
      let row = rows.find(
        (row) => row.id === id && row.productoId === line.productoId,
      );
      if (!product?.base)
        throw new ProductUnitError(
          "Producto sin unidad de inventario confirmada.",
        );
      const accepted = trusted?.[index];
      if (accepted) {
        if (
          accepted.presentacionId !== id ||
          accepted.unidadBaseId !== product.base ||
          Number(accepted.cantidad) !== line.cantidad ||
          accepted.precioUnitario !==
            (mode === "venta" ? line.precioUnitario : line.costoUnitario)
        )
          throw new ProductUnitError(
            "La línea no coincide con la revisión aceptada.",
          );
        return {
          ...line,
          unidadSnapshot: accepted,
          presentacionId: id,
          presentacionVersion: accepted.version,
        };
      }
      const context = currentBusinessContext(),
        expected = line.presentacionVersion ?? line.unidadSnapshot?.version;
      // Offline snapshots must match a server-authored catalog revision, never a client-supplied factor.
      if (
        row?.version !== expected &&
        line.unidadSnapshot &&
        context?.operationId &&
        context.deviceId &&
        context.identity?.type === mode
      ) {
        const [audit] = await tx.execute(
          sql`select datos_despues from auditoria where empresa_id=${empresaId}::uuid and tabla='producto_unidades' and registro_id=${id} and accion in ('presentacion.creada','presentacion.actualizada') and datos_despues->>'version'=${String(expected)} limit 1`,
        );
        const historical = audit?.datos_despues as
          | Record<string, unknown>
          | undefined;
        if (historical?.productoId === line.productoId) {
          const validated = productPresentationSchema.safeParse({
            id,
            unidadId: historical.unidadId,
            nombre: historical.nombre,
            factor: historical.factorExacto,
            precio: Number(historical.precioVenta),
            esCompra: historical.esCompra,
            esVenta: historical.esVenta,
            activa: historical.activa,
            version: historical.version,
            soloEnteros: historical.soloEnteros,
          });
          if (validated.success) {
            const p = validated.data;
            row = {
              ...row,
              id,
              productoId: line.productoId,
              unidadId: p.unidadId,
              nombre: p.nombre,
              factor: p.factor,
              factorExacto: p.factor,
              precioVenta: String(p.precio),
              esCompra: p.esCompra,
              esVenta: p.esVenta,
              activa: p.activa,
              version: p.version,
              soloEnteros: p.soloEnteros,
              codigoBarras: null,
              referenciaCodigo: null,
              equivalencia: null,
              eliminadoEn: null,
              actualizadoEn: new Date(),
            };
          }
        }
      }
      if (
        !row ||
        !row.activa ||
        row.eliminadoEn ||
        (mode === "venta" ? !row.esVenta : !row.esCompra)
      )
        throw new ProductUnitError(
          "La presentación ya no está disponible para esta operación.",
        );
      if (
        (line.presentacionVersion ?? line.unidadSnapshot?.version) !==
        row.version
      )
        throw new ProductUnitError(
          "La presentación cambió. Se conserva la operación original para revisión.",
          "UNIT_VERSION_CONFLICT",
        );
      const price = mode === "venta" ? line.precioUnitario : line.costoUnitario;
      if (price === undefined)
        throw new ProductUnitError("Precio de presentación no válido.");
      const presentation: ProductPresentation = {
        id: row.id,
        unidadId: row.unidadId,
        nombre: row.nombre ?? "Presentación",
        factor: row.factorExacto ?? row.factor,
        precio: price,
        codigoBarras: row.codigoBarras,
        activa: true,
        esCompra: row.esCompra,
        esVenta: row.esVenta,
        version: row.version,
        soloEnteros: row.soloEnteros,
      };
      const snapshot = productUnitSnapshot(
        presentation,
        product.base,
        line.cantidad,
        price,
      );
      if (
        line.unidadSnapshot &&
        JSON.stringify({
          ...line.unidadSnapshot,
          soloEnteros: line.unidadSnapshot.soloEnteros ?? false,
        }) !== JSON.stringify(snapshot)
      ) {
        // Compare named values; JSON key ordering is not part of the wire contract.
        if (
          Object.entries(snapshot).some(
            ([key, value]) =>
              line.unidadSnapshot![key as keyof ProductUnitSnapshot] !== value,
          )
        )
          throw new ProductUnitError(
            "La equivalencia enviada no coincide con la configuración autorizada.",
          );
      }
      return {
        ...line,
        presentacionId: id,
        presentacionVersion: row.version,
        unidadSnapshot: snapshot,
      };
    }),
  );
  await tx.execute(
    sql`select set_config('app.product_units_protocol','1',true)`,
  );
  return result;
}
