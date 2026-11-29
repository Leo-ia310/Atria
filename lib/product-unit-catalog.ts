import { and, eq, sql } from "drizzle-orm";
import {
  productos,
  productoUnidades,
  unidadesMedida,
  auditoria,
} from "./db/schema";
import type { TX } from "./contabilidad/helpers";
import {
  configurePresentationSchema,
  productPresentationFactor,
  presentationQuantity,
  type ConfigurePresentation,
} from "./product-units";

export async function productUnitsAvailable(tx: TX): Promise<boolean> {
  const [row] = await tx.execute(
    sql`select count(*)=13 ready from information_schema.columns where table_schema='public' and ((table_name='producto_unidades' and column_name in ('factor_exacto','referencia_codigo','equivalencia','nombre','precio_venta','codigo_barras','activa','version','solo_enteros','actualizado_en','eliminado_en')) or (table_name in ('venta_detalle','compra_detalle') and column_name='unidad_snapshot'))`,
  );
  return row.ready === true;
}

export async function loadProductPresentations(
  tx: TX,
  empresaId: string,
  productId: string,
): Promise<ConfigurePresentation[]> {
  const rows = await tx.execute(
    sql`select u.id,coalesce(u.nombre,m.nombre) nombre,coalesce(u.referencia_codigo,b.codigo) referencia_codigo,coalesce(u.equivalencia,u.factor_exacto,u.factor)::text equivalencia,coalesce(u.precio_venta,p.precio_base*coalesce(u.factor_exacto,u.factor))::text precio,u.es_compra,u.es_venta,u.activa,u.solo_enteros,u.version,u.codigo_barras from producto_unidades u join productos p on p.id=u.producto_id join unidades_medida m on m.id=u.unidad_id left join unidades_medida b on b.id=p.unidad_base_id where p.id=${productId}::uuid and p.empresa_id=${empresaId}::uuid and u.eliminado_en is null order by coalesce(u.nombre,m.nombre),u.id`,
  );
  return rows.flatMap((row) => {
    const parsed = configurePresentationSchema.safeParse({
      id: row.id,
      nombre: row.nombre,
      referenciaCodigo: row.referencia_codigo,
      equivalencia: row.equivalencia,
      precio: Number(row.precio),
      esCompra: row.es_compra,
      esVenta: row.es_venta,
      activa: row.activa,
      soloEnteros: row.solo_enteros,
      version: row.version,
      codigoBarras: row.codigo_barras,
    });
    return parsed.success ? [parsed.data] : [];
  });
}

export async function validateProductBase(
  tx: TX,
  empresaId: string,
  baseId: string | null | undefined,
  productId?: string,
) {
  if (baseId === undefined) return;
  if (baseId) {
    const [unit] = await tx
      .select({ id: unidadesMedida.id })
      .from(unidadesMedida)
      .where(
        and(
          eq(unidadesMedida.id, baseId),
          eq(unidadesMedida.empresaId, empresaId),
        ),
      );
    if (!unit) throw Error("Unidad de inventario no autorizada.");
  }
  if (!productId) return;
  const [product] = await tx
    .select({ unidadBaseId: productos.unidadBaseId })
    .from(productos)
    .where(and(eq(productos.id, productId), eq(productos.empresaId, empresaId)))
    .for("update");
  if (!product) throw Error("Producto no autorizado.");
  if ((product.unidadBaseId ?? null) === (baseId || null)) return;
  if (product.unidadBaseId)
    throw Error(
      "La unidad de inventario ya está definida. Cambiarla requiere conciliación, no una edición de producto.",
    );
  const rows = await tx.execute(
    sql`select id from movimientos_inventario where producto_id=${productId}::uuid and empresa_id=${empresaId}::uuid limit 1`,
  );
  if (rows.length)
    throw Error(
      "El producto tiene movimientos sin unidad confirmada. Requiere conciliación antes de asignarla.",
    );
}

/** Called inside the existing product transaction, after permission checks. */
export async function saveProductPresentations(
  tx: TX,
  user: { empresaId: string; id: string },
  productId: string,
  baseId: string | null | undefined,
  inputs: ConfigurePresentation[] | undefined,
) {
  if (inputs === undefined || inputs.length === 0) return; // Older clients must not erase presentation configuration.
  if (!(await productUnitsAvailable(tx)))
    throw Error(
      "ARCA Cloud requiere la migración de unidades antes de configurar presentaciones.",
    );
  if (!baseId)
    throw Error(
      "Selecciona una unidad de inventario antes de configurar presentaciones.",
    );
  const [product] = await tx
    .select()
    .from(productos)
    .where(
      and(eq(productos.id, productId), eq(productos.empresaId, user.empresaId)),
    )
    .for("update");
  if (!product) throw Error("Producto no autorizado.");
  const [base] = await tx
    .select()
    .from(unidadesMedida)
    .where(
      and(
        eq(unidadesMedida.id, baseId),
        eq(unidadesMedida.empresaId, user.empresaId),
      ),
    );
  if (!base) throw Error("Unidad de inventario no autorizada.");
  const ids = new Set<string>();
  for (const raw of inputs) {
    const input = configurePresentationSchema.parse(raw);
    if (ids.has(input.id)) throw Error("Presentación duplicada.");
    ids.add(input.id);
    const factor = productPresentationFactor(
      input.equivalencia,
      input.referenciaCodigo,
      base.codigo,
    );
    const [previous] = await tx
      .select()
      .from(productoUnidades)
      .where(
        and(
          eq(productoUnidades.id, input.id),
          eq(productoUnidades.productoId, productId),
        ),
      )
      .for("update");
    if (previous && previous.productoId !== productId)
      throw Error("Presentación no autorizada.");
    const equivalence = productPresentationFactor(
      input.equivalencia,
      input.referenciaCodigo,
      input.referenciaCodigo,
    );
    const unchanged =
      previous &&
      previous.nombre === input.nombre &&
      previous.factorExacto === factor &&
      previous.referenciaCodigo === input.referenciaCodigo &&
      previous.equivalencia === equivalence &&
      previous.precioVenta === input.precio.toFixed(4) &&
      (previous.codigoBarras ?? null) ===
        (input.codigoBarras?.trim() || null) &&
      previous.esCompra === input.esCompra &&
      previous.esVenta === input.esVenta &&
      previous.activa === input.activa &&
      previous.soloEnteros === input.soloEnteros;
    if (unchanged) continue;
    if ((previous?.version ?? 0) !== input.version)
      throw Error(
        "La presentación cambió en otro equipo. Actualiza antes de guardar.",
      );
    const [unit] = await tx
      .select()
      .from(unidadesMedida)
      .where(eq(unidadesMedida.id, previous?.unidadId ?? input.id));
    if (unit && unit.empresaId !== user.empresaId)
      throw Error("Unidad no autorizada.");
    if (!unit)
      await tx
        .insert(unidadesMedida)
        .values({
          id: input.id,
          empresaId: user.empresaId,
          codigo: `PRS_${input.id.replaceAll("-", "")}`,
          nombre: input.nombre,
          esBase: false,
        });
    const code = input.codigoBarras?.trim() || null;
    if (code) {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${user.empresaId + ":barcode:" + code},0))`,
      );
      const conflict = await tx.execute(
        sql`select id from productos where empresa_id=${user.empresaId}::uuid and codigo_barras=${code} and eliminado_en is null union all select u.id from producto_unidades u join productos p on p.id=u.producto_id where p.empresa_id=${user.empresaId}::uuid and u.codigo_barras=${code} and u.id<>${input.id}::uuid and u.eliminado_en is null limit 1`,
      );
      if (conflict.length)
        throw Error("Ese código de barras ya está asignado.");
    }
    const values = {
      productoId: productId,
      unidadId: unit?.id ?? input.id,
      nombre: input.nombre,
      factor: presentationQuantity("1", factor),
      factorExacto: factor,
      referenciaCodigo: input.referenciaCodigo,
      equivalencia: equivalence,
      precioVenta: input.precio.toFixed(4),
      codigoBarras: code,
      esCompra: input.esCompra,
      esVenta: input.esVenta,
      activa: input.activa,
      soloEnteros: input.soloEnteros,
      version: input.version + 1,
      actualizadoEn: new Date(),
    };
    if (previous)
      await tx
        .update(productoUnidades)
        .set(values)
        .where(eq(productoUnidades.id, input.id));
    else await tx.insert(productoUnidades).values({ id: input.id, ...values });
    await tx
      .insert(auditoria)
      .values({
        empresaId: user.empresaId,
        usuarioId: user.id,
        accion: previous ? "presentacion.actualizada" : "presentacion.creada",
        tabla: "producto_unidades",
        registroId: input.id,
        datosAntes: previous ?? null,
        datosDespues: {
          ...values,
          referenciaCodigo: input.referenciaCodigo,
          equivalencia: input.equivalencia,
        },
      });
  }
  await tx
    .update(productos)
    .set({ actualizadoEn: new Date() })
    .where(
      and(eq(productos.id, productId), eq(productos.empresaId, user.empresaId)),
    );
}
