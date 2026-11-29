import {productUnitChoices} from "@/lib/product-units";
import {productUnitsAvailable} from "@/lib/product-unit-catalog";
import {dbConEmpresa} from "@/lib/db";
import {sql} from "drizzle-orm";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  proveedores, almacenes, sucursales, cuentasFinancieras, productos, impuestos } from "@/lib/db/schema";
import { requireSession } from "@/lib/actions/session-helpers";
import { getEmpresaMetadata } from "@/lib/tenant-data";
import { PageHeader } from "@/components/layout/PageHeader";
import { NuevaCompraForm } from "@/components/compras/NuevaCompraForm";
import { getSucursalScope, selectedSucursalIds } from "@/lib/sucursal-scope";
import { getPoliticasNegocio } from "@/lib/politicas-negocio";

export default async function NuevaCompraPage() {
  const user = await requireSession();
  const [empresa, scope, politicas] = await Promise.all([
    getEmpresaMetadata(user.empresaId),
    getSucursalScope(user),
    getPoliticasNegocio(user.empresaId),
  ]);
  const sucursalIds = selectedSucursalIds(scope);

  const [provs, alms, cfs, prods, imps] = await Promise.all([
    db
      .select({
        id: proveedores.id,
        razonSocial: proveedores.razonSocial,
        diasCredito: proveedores.diasCredito,
      })
      .from(proveedores)
      .where(and(eq(proveedores.empresaId, user.empresaId), isNull(proveedores.eliminadoEn))),
    db
      .select({ id: almacenes.id, nombre: almacenes.nombre, sucursal: sucursales.nombre })
      .from(almacenes)
      .leftJoin(sucursales, eq(sucursales.id, almacenes.sucursalId))
      .where(
        and(
          eq(almacenes.empresaId, user.empresaId),
          eq(almacenes.activo, true),
          sucursalIds ? inArray(almacenes.sucursalId, sucursalIds) : undefined,
        ),
      ),
    db
      .select({ id: cuentasFinancieras.id, nombre: cuentasFinancieras.nombre })
      .from(cuentasFinancieras)
      .where(
        and(
          eq(cuentasFinancieras.empresaId, user.empresaId),
          eq(cuentasFinancieras.activa, true),
        ),
      ),
    db
      .select({
        id: productos.id,
        sku: productos.sku,
        nombre: productos.nombre,
        costoPromedio: productos.costoPromedio,
        impuestoId: productos.impuestoId,
      })
      .from(productos)
      .where(
        and(
          eq(productos.empresaId, user.empresaId),
          eq(productos.activo, true),
          isNull(productos.eliminadoEn),
        ),
      ),
    db
      .select({ id: impuestos.id, tasa: impuestos.tasa })
      .from(impuestos)
      .where(eq(impuestos.empresaId, user.empresaId)),
  ]);

  const unitRows=await dbConEmpresa(user.empresaId,async tx=>await productUnitsAvailable(tx)?tx.execute(sql`select u.* from producto_unidades u join productos p on p.id=u.producto_id where p.empresa_id=${user.empresaId}::uuid and u.eliminado_en is null`):[]);
  const mapaImp = new Map(imps.map((i) => [i.id, parseFloat(i.tasa)]));

  return (
    <div>
      <PageHeader
        title="Registrar compra"
        subtitle={`Entrada de inventario + cuenta por pagar (si aplica)${scope.visible ? ` - ${scope.etiqueta}` : ""}`}
      />
      <NuevaCompraForm
        pais={empresa?.pais ?? "NI"}
        proveedores={provs.map((p) => ({
          value: p.id,
          label: p.razonSocial,
          diasCredito:
            p.diasCredito > 0
              ? p.diasCredito
              : politicas.diasCreditoProveedorDefault,
        }))}
        almacenes={alms.map((a) => ({
          value: a.id,
          label: scope.visible && a.sucursal ? `${a.nombre} - ${a.sucursal}` : a.nombre,
        }))}
        cuentasFinancieras={cfs}
        productos={prods.flatMap((p) => productUnitChoices({
          id: p.id,
          sku: p.sku,
          nombre: p.nombre,
          precio:parseFloat(p.costoPromedio),codigoBarras:"",costoActual: parseFloat(p.costoPromedio),
          impuestoTasa: p.impuestoId ? (mapaImp.get(p.impuestoId) ?? 0) : 0,
        },unitRows.filter(row=>row.producto_id===p.id),"compra").map(choice=>({...choice,costoActual:choice.presentacionId?parseFloat(p.costoPromedio)*Number(unitRows.find(row=>row.id===choice.presentacionId)?.factor_exacto??1):choice.costoActual})))}
      />
    </div>
  );
}
