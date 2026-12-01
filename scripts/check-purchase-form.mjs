import assert from "node:assert/strict";
export async function checkPurchaseForm({
  db,
  s,
  sql,
  user,
  branch,
  warehouse,
  product,
  account,
  day,
  op,
  applyDesktopOperation,
  device1,
  device2,
}) {
  const supplier = op("proveedor", { nombre: "Proveedor formulario QA" });
  await applyDesktopOperation(user, device1, [branch], supplier);
  const purchase = (extra = {}) =>
    op("compra_form_v1", {
      purchaseFormVersion: 1,
      proveedorId: supplier.entityId,
      almacenId: warehouse,
      numeroFactura: "FAC-PARITY",
      fecha: new Date().toISOString(),
      fechaDocumento: day,
      esCredito: false,
      diasCredito: 0,
      cuentaFinancieraId: account,
      subtotal: 8.2468,
      impuesto: 1.237,
      total: 9.4838,
      lines: [
        {
          productoId: product,
          cantidad: 2,
          costoUnitario: 4.1234,
          impuesto: 1.237,
        },
      ],
      ...extra,
    });
  const cash = purchase();
  await Promise.all([
    applyDesktopOperation(user, device1, [branch], cash),
    applyDesktopOperation(user, device1, [branch], cash),
  ]);
  await applyDesktopOperation(user, device1, [branch], cash);
  const [saved] = await db.execute(
    sql`select numero_factura,fecha::text,es_credito,total from compras where id=${cash.entityId}::uuid`,
  );
  assert.equal(saved.numero_factura, "FAC-PARITY");
  assert.equal(saved.fecha, day);
  assert.equal(saved.es_credito, false);
  assert.equal(Number(saved.total), 9.4838);
  assert.equal(
    (
      await db.execute(
        sql`select count(*)::int n from cuentas_por_pagar where compra_id=${cash.entityId}::uuid`,
      )
    )[0].n,
    0,
  );
  assert.equal(
    (
      await db.execute(
        sql`select count(*)::int n from movimientos_inventario where referencia_id=${cash.entityId}::uuid`,
      )
    )[0].n,
    1,
  );
  const credit = purchase({
    numeroFactura: "FAC-CREDIT",
    esCredito: true,
    diasCredito: 15,
    impuesto: 0,
    total: 8.2468,
    lines: [
      { productoId: product, cantidad: 2, costoUnitario: 4.1234, impuesto: 0 },
    ],
  });
  await applyDesktopOperation(user, device2, [branch], credit);
  assert.equal(
    (
      await db.execute(
        sql`select count(*)::int n from cuentas_por_pagar where compra_id=${credit.entityId}::uuid`,
      )
    )[0].n,
    1,
  );
  const invalid = purchase({ purchaseFormVersion: 2 });
  await assert.rejects(
    applyDesktopOperation(user, device1, [branch], invalid),
    /UNSUPPORTED_PURCHASE_FORM_VERSION/,
  );
  const badTax = purchase({ impuesto: 4 });
  await assert.rejects(
    applyDesktopOperation(user, device1, [branch], badTax),
    /impuesto/,
  );
  await assert.rejects(
    applyDesktopOperation(user, device1, [], purchase()),
    /Sucursal|Almacén/,
  );
  await assert.rejects(
    applyDesktopOperation(
      { ...user, empresaId: crypto.randomUUID() },
      device1,
      [branch],
      purchase(),
    ),
    /contexto/i,
  );
  const legacy = op("compra", {
    proveedorId: supplier.entityId,
    almacenId: warehouse,
    numeroLocal: "LEGACY",
    fecha: new Date().toISOString(),
    subtotal: 4,
    impuesto: 0,
    total: 4,
    lines: [{ productoId: product, cantidad: 1, costoUnitario: 4 }],
  });
  await applyDesktopOperation(user, device1, [branch], legacy);
  assert.equal(
    (
      await db.execute(
        sql`select es_credito from compras where id=${legacy.entityId}::uuid`,
      )
    )[0].es_credito,
    true,
  );
  console.log(
    JSON.stringify({
      purchaseFormCloudCashCredit: true,
      purchaseFormExactDateTaxInvoice: true,
      purchaseFormConcurrentRetry: true,
      purchaseFormScope: true,
      legacyPurchaseCompatible: true,
    }),
  );
}
