import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
export async function checkProductUnits({
  db,
  s,
  sql,
  user,
  branch,
  warehouse,
  product,
  method,
  day,
  op,
  applyDesktopOperation,
  device1,
  device2,
}) {
  assert.equal(
    new URL(process.env.ARCA_TEST_DATABASE_URL).hostname,
    "127.0.0.1",
  );
  // Reproduce a deployment before 0033, exclusively in the disposable fixture.
  await db.execute(sql`alter table venta_detalle drop column unidad_snapshot`);
  await db.execute(sql`alter table compra_detalle drop column unidad_snapshot`);
  const { inAuthenticatedUserContext: withUser } =
    await import("../lib/authenticated-user-context.ts");
  const { procesarVenta } = await import("../lib/actions/ventas.ts");
  const { procesarCompra } = await import("../lib/actions/compras.ts");
  const legacySale = await withUser(user, () =>
    procesarVenta(
      {
        sucursalId: branch,
        almacenId: warehouse,
        esCredito: false,
        items: [
          {
            productoId: product,
            cantidad: 1,
            precioUnitario: 10,
            costoUnitario: 4,
            descuento: 0,
            impuesto: 0,
          },
        ],
        pagos: [{ formaPagoId: method, monto: 10 }],
      },
      randomUUID(),
    ),
  );
  assert.equal(legacySale.ok, true, JSON.stringify(legacySale));
  const legacySupplier = op("proveedor", {
    nombre: "Proveedor anterior a 0033",
    razonSocial: "Proveedor anterior a 0033",
  });
  await applyDesktopOperation(user, device1, [branch], legacySupplier);
  const legacyPurchase = await withUser(user, () =>
    procesarCompra(
      {
        proveedorId: legacySupplier.entityId,
        almacenId: warehouse,
        fecha: day,
        esCredito: true,
        diasCredito: 30,
        items: [
          { productoId: product, cantidad: 1, costoUnitario: 4, impuesto: 0 },
        ],
      },
      randomUUID(),
    ),
  );
  assert.equal(legacyPurchase.ok, true, JSON.stringify(legacyPurchase));
  console.log(
    JSON.stringify({
      webSaleBeforeUnitsMigration: "passed",
      webPurchaseBeforeUnitsMigration: "passed",
    }),
  );
  await db.execute(
    sql`alter table venta_detalle add column unidad_snapshot jsonb`,
  );
  await db.execute(
    sql`alter table compra_detalle add column unidad_snapshot jsonb`,
  );
  const migration = await fs.readFile(
    new URL("../lib/db/migrations/0033_product_units.sql", import.meta.url),
    "utf8",
  );
  for (let run = 0; run < 2; run++)
    await db.transaction(async (tx) => {
      for (const statement of migration.split("--> statement-breakpoint"))
        if (statement.trim()) await tx.execute(sql.raw(statement));
    });
  const { saveProductPresentations, loadProductPresentations } =
    await import("../lib/product-unit-catalog.ts");
  const [base] = await db.execute(
    sql`select id from unidades_medida where empresa_id=${user.empresaId}::uuid and codigo='LB'`,
  );
  const unit = String(base.id),
    pack = randomUUID();
  await db.execute(
    sql`update productos set unidad_base_id=${unit}::uuid where id=${product}::uuid`,
  );
  const input = {
    id: pack,
    nombre: "Saco 100 lb",
    referenciaCodigo: "LB",
    equivalencia: "100",
    precio: 800,
    esCompra: true,
    esVenta: true,
    activa: true,
    soloEnteros: true,
    version: 0,
  };
  await db.transaction((tx) =>
    saveProductPresentations(tx, user, product, unit, [input]),
  );
  const catalog = await db.transaction((tx) =>
    loadProductPresentations(tx, user.empresaId, product),
  );
  assert.equal(catalog[0].version, 1);
  const sale = (quantity, withPack = true) =>
    op(withPack ? "venta_unidades_v1" : "venta", {
      sucursalId: branch,
      almacenId: warehouse,
      fecha: new Date().toISOString(),
      esCredito: false,
      lines: [
        {
          productoId: product,
          cantidad: quantity,
          precioUnitario: withPack ? 800 : 10,
          costoUnitario: 4,
          impuesto: 0,
          descuento: 0,
          ...(withPack ? { presentacionId: pack, presentacionVersion: 1 } : {}),
        },
      ],
      payments: [
        { formaPagoId: method, monto: quantity * (withPack ? 800 : 10) },
      ],
    });
  const first = sale(2),
    second = sale(5, false);
  const [stockBefore] = await db.execute(
    sql`select cantidad from existencias where producto_id=${product}::uuid and almacen_id=${warehouse}::uuid`,
  );
  const result = await applyDesktopOperation(user, device1, [branch], first);
  assert.equal(result.ok, true);
  await Promise.all(
    Array.from({ length: 4 }, () =>
      applyDesktopOperation(user, device1, [branch], first),
    ),
  );
  await applyDesktopOperation(user, device2, [branch], second);
  const [stock] = await db.execute(
    sql`select cantidad from existencias where producto_id=${product}::uuid and almacen_id=${warehouse}::uuid`,
  );
  assert.equal(Number(stockBefore.cantidad) - Number(stock.cantidad), 205);
  const [detail] = await db.execute(
    sql`select cantidad,unidad_snapshot from venta_detalle where venta_id=${first.entityId}::uuid`,
  );
  assert.equal(Number(detail.cantidad), 200);
  assert.equal(detail.unidad_snapshot.cantidad, "2");
  assert.equal(detail.unidad_snapshot.cantidadBase, "200.0000");
  const [counts] = await db.execute(
    sql`select count(*)::int n from movimientos_inventario where referencia_id=${first.entityId}::uuid`,
  );
  assert.equal(counts.n, 1);
  await db.transaction((tx) =>
    saveProductPresentations(tx, user, product, unit, [
      { ...input, version: 1, precio: 810 },
    ]),
  );
  assert.equal(
    (await applyDesktopOperation(user, device1, [branch], first)).ventaId,
    result.ventaId,
    "replay survives catalog change",
  );
  await assert.rejects(
    applyDesktopOperation(user, device2, [branch], sale(1)),
    (e) => e.code === "UNIT_VERSION_CONFLICT",
  );
  const { productUnitSnapshot } = await import("../lib/product-units.ts");
  const offline = sale(1);
  offline.payload.lines[0].unidadSnapshot = productUnitSnapshot(
    {
      id: pack,
      unidadId: pack,
      nombre: "Saco 100 lb",
      factor: "100.000000000000",
      precio: 800,
      esCompra: true,
      esVenta: true,
      activa: true,
      soloEnteros: true,
      version: 1,
    },
    unit,
    1,
  );
  assert.equal(
    (await applyDesktopOperation(user, device2, [branch], offline)).ok,
    true,
  );
  const [oldLine] = await db.execute(
    sql`select unidad_snapshot from venta_detalle where venta_id=${offline.entityId}::uuid`,
  );
  assert.equal(oldLine.unidad_snapshot.version, 1);
  const tampered = sale(1);
  tampered.payload.lines[0].unidadSnapshot = {
    ...offline.payload.lines[0].unidadSnapshot,
    factor: "50.000000000000",
    cantidadBase: "50.0000",
  };
  await assert.rejects(
    applyDesktopOperation(user, device2, [branch], tampered),
    (e) => e.code === "UNIT_CONFLICT",
  );
  console.log(
    JSON.stringify({
      unitOfflineOriginalCatalogRevision: "passed",
      unitForgedHistoricalFactorRejected: "passed",
    }),
  );
  const foreign = sale(1);
  foreign.empresaId = randomUUID();
  await assert.rejects(
    applyDesktopOperation(user, device2, [branch], foreign),
    (e) => e.code === "TENANT_MISMATCH",
  );
  const fraction = sale(0.5);
  fraction.payload.lines[0].presentacionVersion = 2;
  fraction.payload.lines[0].precioUnitario = 810;
  fraction.payload.payments[0].monto = 405;
  await assert.rejects(
    applyDesktopOperation(user, device2, [branch], fraction),
  );
  const { inAuthenticatedUserContext } =
    await import("../lib/authenticated-user-context.ts");
  const { procesarVentaConPresentaciones } =
    await import("../lib/actions/ventas.ts");
  const key = randomUUID(),
    webInput = {
      sucursalId: branch,
      almacenId: warehouse,
      esCredito: false,
      items: [
        {
          productoId: product,
          cantidad: 1,
          presentacionId: pack,
          presentacionVersion: 2,
          precioUnitario: 810,
          costoUnitario: 4,
          descuento: 0,
          impuesto: 0,
        },
      ],
      pagos: [{ formaPagoId: method, monto: 810 }],
    };
  const results = await Promise.all(
    Array.from({ length: 5 }, () =>
      inAuthenticatedUserContext(user, () =>
        procesarVentaConPresentaciones(webInput, key),
      ),
    ),
  );
  assert.ok(results.every((row) => row.ok));
  assert.equal(new Set(results.map((row) => row.ventaId)).size, 1);
  const supplier = op("proveedor", {
    nombre: "Proveedor unidades",
    razonSocial: "Proveedor unidades",
  });
  await applyDesktopOperation(user, device1, [branch], supplier);
  const purchase = op("compra_unidades_v1", {
    sucursalId: branch,
    almacenId: warehouse,
    proveedorId: supplier.entityId,
    fecha: new Date().toISOString(),
    esCredito: true,
    lines: [
      {
        productoId: product,
        cantidad: 2,
        costoUnitario: 400,
        presentacionId: pack,
        presentacionVersion: 2,
      },
    ],
    impuesto: 0,
  });
  const purchaseResult = await applyDesktopOperation(
    user,
    device1,
    [branch],
    purchase,
  );
  assert.equal(purchaseResult.ok, true);
  await applyDesktopOperation(user, device1, [branch], purchase);
  const [purchaseLine] = await db.execute(
    sql`select cantidad,subtotal,unidad_snapshot from compra_detalle where compra_id=${purchase.entityId}::uuid`,
  );
  assert.equal(Number(purchaseLine.cantidad), 200);
  assert.equal(Number(purchaseLine.subtotal), 800);
  assert.equal(purchaseLine.unidad_snapshot.cantidad, "2");
  const mixed = sale(1);
  mixed.payload.lines[0].presentacionVersion = 2;
  mixed.payload.lines[0].precioUnitario = 810;
  mixed.payload.lines.push({
    productoId: product,
    cantidad: 5,
    precioUnitario: 10,
    costoUnitario: 4,
    impuesto: 0,
    descuento: 0,
  });
  mixed.payload.payments[0].monto = 860;
  await applyDesktopOperation(user, device2, [branch], mixed);
  const [movementCount] = await db.execute(
    sql`select count(*)::int n,sum(cantidad)::float8 quantity from movimientos_inventario where referencia_id=${mixed.entityId}::uuid`,
  );
  assert.equal(movementCount.n, 2);
  assert.equal(movementCount.quantity, -105);
  const { executeCommercial } = await import("../lib/commercial-service.ts");
  for (const suffix of [
    "ver",
    "crear",
    "editar",
    "enviar",
    "aceptar",
    "convertir",
  ]) {
    const [permission] = await db
      .insert(s.permisos)
      .values({ clave: `cotizacion.${suffix}`, modulo: "cotizaciones" })
      .onConflictDoUpdate({
        target: s.permisos.clave,
        set: { modulo: "cotizaciones" },
      })
      .returning();
    await db
      .insert(s.rolPermisos)
      .values({ rolId: user.rolId, permisoId: permission.id })
      .onConflictDoNothing();
  }
  const command = (data, device = device1) =>
    executeCommercial(
      user,
      {
        requestId: randomUUID(),
        kind: "cotizacion",
        sucursalId: branch,
        ...data,
      },
      device,
      [branch],
    );
  const document = await command({
    action: "create",
    draft: {
      unitProtocol: 1,
      sucursalId: branch,
      fecha: day,
      moneda: "NIO",
      items: [
        {
          productoId: product,
          presentacionId: pack,
          presentacionVersion: 2,
          cantidad: 1,
          precioUnitario: 900,
          descuento: 0,
          tasa: 0,
        },
      ],
    },
  });
  assert.equal(document.ok, true, JSON.stringify(document));
  const quote = document.document;
  assert.equal(quote.snapshot.items[0].unidadSnapshot.cantidadBase, "100.0000");
  for (const state of ["enviada", "aceptada"]) {
    const result = await command({
      action: "state",
      id: quote.id,
      expectedVersion: 1,
      state,
      evidence: "Entrega manual de prueba",
    });
    assert.equal(result.ok, true, JSON.stringify(result));
  }
  await db.transaction((tx) =>
    saveProductPresentations(tx, user, product, unit, [
      { ...input, version: 2, precio: 820 },
    ]),
  );
  const convert = {
    action: "convert",
    id: quote.id,
    expectedVersion: 1,
    settlement: {
      almacenId: warehouse,
      esCredito: false,
      diasCredito: 0,
      pagos: [{ formaPagoId: method, monto: 900 }],
    },
  };
  const converted = await Promise.all([
    command(convert),
    command(convert, device2),
  ]);
  assert.ok(
    converted.every((r) => r.ok),
    JSON.stringify(converted),
  );
  assert.equal(new Set(converted.map((r) => r.ventaId)).size, 1);
  const [convertedLine] = await db.execute(
    sql`select cantidad,unidad_snapshot,subtotal from venta_detalle where venta_id=${converted[0].ventaId}::uuid`,
  );
  assert.equal(Number(convertedLine.cantidad), 100);
  assert.equal(Number(convertedLine.subtotal), 900);
  assert.equal(convertedLine.unidad_snapshot.version, 2);
  const downgrade = await command({
    action: "revise",
    id: quote.id,
    expectedVersion: 1,
    draft: {
      sucursalId: branch,
      fecha: day,
      moneda: "NIO",
      items: [
        {
          productoId: product,
          cantidad: 1,
          precioUnitario: 10,
          descuento: 0,
          tasa: 0,
        },
      ],
    },
  });
  assert.equal(downgrade.ok, false);
  console.log(
    JSON.stringify({
      unitAcceptedSnapshot: "passed",
      unitQuoteConcurrentConversion: "passed",
      unitQuoteNegotiatedPrice: "passed",
      unitOldEditorBlocked: "passed",
    }),
  );
  console.log(
    JSON.stringify({
      unitWebConcurrentAttempt: "passed",
      unitPurchaseRetry: "passed",
      unitMixedPresentationOneProduct: "passed",
      unitMigrationIdempotent: "passed",
    }),
  );
  console.log(
    JSON.stringify({
      unitStock: "passed",
      unitRetry: "passed",
      unitSnapshot: "passed",
      unitVersionConflict: "passed",
      unitTenant: "passed",
      wholePackages: "passed",
    }),
  );
}
