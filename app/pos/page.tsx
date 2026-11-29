import { redirect } from "next/navigation";
import { and, desc, eq, isNull, or, sql } from "drizzle-orm";
import {productUnitChoices} from "@/lib/product-units";
import {productUnitsAvailable} from "@/lib/product-unit-catalog";
import { dbConEmpresa } from "@/lib/db";
import { db } from "@/lib/db";
import {
  productos,
  clientes,
  almacenes,
  existencias,
  formasPago,
  impuestos,
  cajas,
  sesionesCaja,
} from "@/lib/db/schema";
import { requireSession } from "@/lib/actions/session-helpers";
import { POSContenedor } from "@/components/pos/POSContenedor";
import { getSucursalScope, selectedSucursalIds } from "@/lib/sucursal-scope";
import { getEmpresaMetadata } from "@/lib/tenant-data";
import { getPoliticasNegocio } from "@/lib/politicas-negocio";

export default async function POSPage() {
  const user = await requireSession();

  const [empresa, scope, politicas] = await Promise.all([
    getEmpresaMetadata(user.empresaId),
    getSucursalScope(user),
    getPoliticasNegocio(user.empresaId),
  ]);
  const sucursalIds = selectedSucursalIds(scope);
  const sucursalIdSet = sucursalIds ? new Set(sucursalIds) : null;
  const sucursalesActivas = scope.sucursales
    .filter((sucursal) => !sucursalIdSet || sucursalIdSet.has(sucursal.id))
    .sort(
      (a, b) =>
        Number(b.esPrincipal) - Number(a.esPrincipal) ||
        a.nombre.localeCompare(b.nombre),
    );

  const sucursalOperativa =
    sucursalIds?.length === 1
      ? sucursalesActivas[0]
      : sucursalesActivas.find((s) => s.esPrincipal) ?? sucursalesActivas[0];

  if (!sucursalOperativa) {
    redirect("/configuracion/sucursales");
  }

  const [almacenOperativo] = await db
    .select({ id: almacenes.id, nombre: almacenes.nombre })
    .from(almacenes)
    .where(
      and(
        eq(almacenes.empresaId, user.empresaId),
        eq(almacenes.sucursalId, sucursalOperativa.id),
        eq(almacenes.activo, true),
      ),
    )
    .orderBy(desc(almacenes.esPrincipal), almacenes.nombre)
    .limit(1);

  if (!almacenOperativo) {
    redirect("/configuracion/sucursales");
  }

  const filtroProductoOperativo = or(
    eq(productos.tipo, "servicio"),
    sql<boolean>`exists (
      select 1
      from ${existencias}
      where ${existencias.empresaId} = ${user.empresaId}
        and ${existencias.almacenId} = ${almacenOperativo.id}
        and ${existencias.productoId} = ${productos.id}
    )`,
  );

  const productosPromise = db
    .select({
      id: productos.id,
      sku: productos.sku,
      codigoBarras: productos.codigoBarras,
      nombre: productos.nombre,
      precio: productos.precioBase,
      unidadNombre:sql<string>`(select nombre from unidades_medida where id=${productos.unidadBaseId} and empresa_id=${user.empresaId}::uuid)`,
      costo: productos.costoPromedio,
      impuestoId: productos.impuestoId,
    })
    .from(productos)
    .where(
      and(
        eq(productos.empresaId, user.empresaId),
        eq(productos.activo, true),
        isNull(productos.eliminadoEn),
        filtroProductoOperativo,
      ),
    )
    .orderBy(desc(productos.creadoEn))
    .limit(500);

  const impuestosPromise = db
    .select({ id: impuestos.id, tasa: impuestos.tasa })
    .from(impuestos)
    .where(eq(impuestos.empresaId, user.empresaId));
  const clientesPromise = db
    .select({
      id: clientes.id,
      nombre: clientes.nombre,
      identificacionFiscal: clientes.identificacionFiscal,
      telefono: clientes.telefono,
      email: clientes.email,
      limiteCredito: clientes.limiteCredito,
      diasCredito: clientes.diasCredito,
      esConsumidorFinal: clientes.esConsumidorFinal,
    })
    .from(clientes)
    .where(and(eq(clientes.empresaId, user.empresaId), isNull(clientes.eliminadoEn)))
    .limit(500);

  const formasPagoPromise = db
    .select({
      id: formasPago.id,
      codigo: formasPago.codigo,
      nombre: formasPago.nombre,
      requiereReferencia: formasPago.requiereReferencia,
    })
    .from(formasPago)
    .where(and(eq(formasPago.empresaId, user.empresaId), eq(formasPago.activa, true)));

  // Sesión de caja abierta para la sucursal operativa (si existe).
  const sesionPromise = db
    .select({ id: sesionesCaja.id, cajaNombre: cajas.nombre })
    .from(sesionesCaja)
    .innerJoin(cajas, eq(cajas.id, sesionesCaja.cajaId))
    .where(
      and(
        eq(sesionesCaja.empresaId, user.empresaId),
        eq(sesionesCaja.estado, "abierta"),
        eq(cajas.empresaId, user.empresaId),
        eq(cajas.sucursalId, sucursalOperativa.id),
      ),
    )
    ;

  // Cajas activas de la sucursal para poder abrir sesión desde el POS.
  const cajasPromise = db
    .select({ id: cajas.id, codigo: cajas.codigo, nombre: cajas.nombre })
    .from(cajas)
    .where(
      and(
        eq(cajas.empresaId, user.empresaId),
        eq(cajas.sucursalId, sucursalOperativa.id),
        eq(cajas.activa, true),
      ),
    );

  const [
    productosList,
    impuestosList,
    clientesList,
    formasPagoList,
    sesionRows,
    cajasSucursal,
  ] = await Promise.all([
    productosPromise,
    impuestosPromise,
    clientesPromise,
    formasPagoPromise,
    sesionPromise,
    cajasPromise,
  ]);
  const unitRows=await dbConEmpresa(user.empresaId,async tx=>await productUnitsAvailable(tx)?tx.execute(sql`select u.* from producto_unidades u join productos p on p.id=u.producto_id where p.empresa_id=${user.empresaId}::uuid and u.eliminado_en is null`):[]);
  const sesionAbierta = sesionRows[0];
  const mapaImpuestos = new Map(
    impuestosList.map((impuesto) => [impuesto.id, parseFloat(impuesto.tasa)]),
  );

  return (
    <POSContenedor
      commercialCurrency={empresa?.moneda ?? "NIO"}
      commercialContextId={`${user.empresaId}:${user.id}`}
      pais={empresa?.pais ?? "NI"}
      sucursalId={sucursalOperativa.id}
      sucursalNombre={sucursalOperativa.nombre}
      almacenId={almacenOperativo.id}
      nombreUsuario={user.nombre}
      hayCajaAbierta={!!sesionAbierta}
      cashSessions={sesionRows.map(row=>({id:row.id,nombre:row.cajaNombre}))}
      cajas={cajasSucursal.map((c) => ({
        value: c.id,
        label: `${c.codigo} — ${c.nombre}`,
      }))}
      productos={productosList.flatMap((p) => productUnitChoices({
        id: p.id,
        sku: p.sku,
        codigoBarras: p.codigoBarras ?? "",
        nombre: p.nombre,
        precio: parseFloat(p.precio),unidadNombre:p.unidadNombre,
        costo: parseFloat(p.costo),
        impuestoTasa: p.impuestoId ? (mapaImpuestos.get(p.impuestoId) ?? 0) : 0,
      },unitRows.filter(row=>row.producto_id===p.id)))}
      clientes={clientesList.map((c) => ({
        id: c.id,
        nombre: c.nombre,
        identificacionFiscal: c.identificacionFiscal,
        telefono: c.telefono,
        email: c.email,
        tieneCredito: parseFloat(c.limiteCredito) > 0,
        diasCredito:
          c.diasCredito > 0
            ? c.diasCredito
            : politicas.diasCreditoClienteDefault,
        esConsumidorFinal: c.esConsumidorFinal,
      }))}
      formasPago={formasPagoList}
    />
  );
}
