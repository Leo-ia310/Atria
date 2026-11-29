import {dbConEmpresa} from "@/lib/db";
import {loadProductPresentations,productUnitsAvailable} from "@/lib/product-unit-catalog";
import { notFound } from "next/navigation";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  categorias,
  marcas,
  unidadesMedida,
  impuestos,
  productos,
  codigosProductoFiscal,
} from "@/lib/db/schema";
import { requireSession } from "@/lib/actions/session-helpers";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProductoForm } from "@/components/productos/ProductoForm";
import { desdeDecimal } from "@/lib/utils";

export default async function EditarProductoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user] = await Promise.all([params, requireSession()]);

  const [producto] = await db
    .select({
      id: productos.id,
      sku: productos.sku,
      codigoBarras: productos.codigoBarras,
      nombre: productos.nombre,
      descripcion: productos.descripcion,
      tipo: productos.tipo,
      categoriaId: productos.categoriaId,
      marcaId: productos.marcaId,
      unidadBaseId: productos.unidadBaseId,
      impuestoId: productos.impuestoId,
      productoFiscalCodigo: productos.productoFiscalCodigo,
      precioBase: productos.precioBase,
      costoPromedio: productos.costoPromedio,
      stockMinimo: productos.stockMinimo,
      stockMaximo: productos.stockMaximo,
      metodoCosteo: productos.metodoCosteo,
      manejaLotes: productos.manejaLotes,
      manejaSeries: productos.manejaSeries,
      fechaVencimiento: productos.fechaVencimiento,
    })
    .from(productos)
    .where(
      and(
        eq(productos.id, id),
        eq(productos.empresaId, user.empresaId),
        isNull(productos.eliminadoEn),
      ),
    )
    .limit(1);

  if (!producto) notFound();
  const presentacionesHabilitadas=await dbConEmpresa(user.empresaId,productUnitsAvailable);
  const presentaciones=presentacionesHabilitadas&&producto.unidadBaseId?await dbConEmpresa(user.empresaId,tx=>loadProductPresentations(tx,user.empresaId,producto.id)):undefined;

  const [cats, mks, uns, imps, fiscales] = await Promise.all([
    db.select({ id: categorias.id, nombre: categorias.nombre }).from(categorias).where(eq(categorias.empresaId, user.empresaId)),
    db.select({ id: marcas.id, nombre: marcas.nombre }).from(marcas).where(eq(marcas.empresaId, user.empresaId)),
    db.select({ id: unidadesMedida.id, nombre: unidadesMedida.nombre, codigo:unidadesMedida.codigo }).from(unidadesMedida).where(eq(unidadesMedida.empresaId, user.empresaId)),
    db.select({ id: impuestos.id, nombre: impuestos.nombre, tasa: impuestos.tasa }).from(impuestos).where(eq(impuestos.empresaId, user.empresaId)),
    db
      .select({
        codigo: codigosProductoFiscal.codigo,
        nombre: codigosProductoFiscal.nombre,
        categoria: codigosProductoFiscal.categoria,
      })
      .from(codigosProductoFiscal)
      .where(eq(codigosProductoFiscal.empresaId, user.empresaId)),
  ]);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={producto.nombre} subtitle={`SKU ${producto.sku}`} />
      <ProductoForm presentacionesHabilitadas={presentacionesHabilitadas}
        productoId={producto.id}
        defaults={{
          sku: producto.sku,
          codigoBarras: producto.codigoBarras ?? "",
          nombre: producto.nombre,
          descripcion: producto.descripcion ?? "",
          tipo: producto.tipo,
          categoriaId: producto.categoriaId ?? "",
          marcaId: producto.marcaId ?? "",
          unidadBaseId: producto.unidadBaseId ?? "",
          presentaciones,
          impuestoId: producto.impuestoId ?? "",
          productoFiscalCodigo: producto.productoFiscalCodigo ?? "GENERAL_TAXABLE",
          precioBase: desdeDecimal(producto.precioBase),
          costoPromedio: desdeDecimal(producto.costoPromedio),
          stockMinimo: desdeDecimal(producto.stockMinimo),
          stockMaximo: producto.stockMaximo ? desdeDecimal(producto.stockMaximo) : undefined,
          metodoCosteo: producto.metodoCosteo,
          manejaLotes: producto.manejaLotes,
          manejaSeries: producto.manejaSeries,
          fechaVencimiento: producto.fechaVencimiento ?? "",
        }}
        categorias={cats.map((c) => ({ value: c.id, label: c.nombre }))}
        marcas={mks.map((m) => ({ value: m.id, label: m.nombre }))}
        unidades={uns.filter(u=>!u.codigo.startsWith("PRS_")).map((u) => ({ value: u.id, label: u.nombre,codigo:u.codigo }))}
        impuestos={imps.map((i) => ({
          value: i.id,
          label: `${i.nombre} (${(parseFloat(i.tasa) * 100).toFixed(0)}%)`,
        }))}
        codigosFiscales={fiscales.map((f) => ({
          value: f.codigo,
          label: `${f.codigo} / ${f.nombre}`,
        }))}
      />
    </div>
  );
}
