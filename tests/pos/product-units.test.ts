import { test } from "node:test";
import assert from "node:assert/strict";
import {
  convertProductQuantity,
  presentationQuantity,
  productPresentationSchema,
  productPresentationFactor,
  productUnitSnapshot,
  productUnitChoices,
  inventoryQuantity,
  productUnitOperationType,
  configurePresentationSchema,
} from "../../lib/product-units";
import { posOfferDraft } from "../../lib/pos-offer-draft";

test("sacks and quintals share a single stock quantity", () => {
  assert.equal(presentationQuantity("2", "100"), "200.0000");
  assert.equal(convertProductQuantity("2", "QQ100LB", "LB"), "200.0000");
  assert.equal(
    Number(presentationQuantity("2", "100")) -
      Number(convertProductQuantity("5", "LB", "LB")),
    195,
  );
});
test("mass and US liquid gallon definitions round once to the stock scale", () => {
  assert.equal(convertProductQuantity("1", "GAL_US", "LT"), "3.7854");
  assert.equal(convertProductQuantity("2", "GAL_US", "ML"), "7570.8236");
  assert.equal(convertProductQuantity("1", "KG", "LB"), "2.2046");
  assert.equal(convertProductQuantity("2.5", "KG", "G"), "2500.0000");
  assert.equal(presentationQuantity("0.3333", "3"), "0.9999");
  assert.equal(
    productPresentationFactor("100", "LB", "LB"),
    "100.000000000000",
  );
  assert.equal(productPresentationFactor("50", "KG", "LB"), "110.231131092439");
  assert.equal(
    productPresentationFactor("50", "KG", "G"),
    "50000.000000000000",
  );
});
test("invalid dimensions, factors and unsafe amounts never become stock", () => {
  for (const [from, to] of [
    ["GAL_US", "KG"],
    ["UND", "LB"],
    ["LB", "LT"],
  ])
    assert.throws(() => convertProductQuantity("1", from, to));
  for (const value of ["-1", "NaN", "Infinity", "1,000", "0"])
    assert.throws(() => presentationQuantity(value, "100"));
  assert.throws(() => presentationQuantity("1", "0"));
  assert.throws(() => presentationQuantity("99999999999999", "1000"));
  assert.throws(() => presentationQuantity("0.000000000001", "0.000000000001"));
  assert.equal(productPresentationSchema.safeParse({}).success, false);
  assert.doesNotThrow(() =>
    configurePresentationSchema.safeParse({
      id: "00000000-0000-4000-8000-000000000001",
      nombre: "",
      referenciaCodigo: "LB",
      equivalencia: "",
      precio: 0,
      esCompra: true,
      esVenta: true,
      activa: true,
      soloEnteros: true,
      version: 0,
    }),
  );
});

test("presentation price and immutable quantity snapshot survive POS offer handoff", () => {
  const id = "00000000-0000-4000-8000-000000000001",
    base = "00000000-0000-4000-8000-000000000002";
  const p = productPresentationSchema.parse({
    id,
    unidadId: id,
    nombre: "Saco 100 lb",
    factor: "100.000000000000",
    precio: 800,
    esCompra: true,
    esVenta: true,
    activa: true,
    version: 1,
    soloEnteros: true,
  });
  const snapshot = productUnitSnapshot(p, base, 2);
  assert.equal(snapshot.cantidadBase, "200.0000");
  assert.equal(
    inventoryQuantity({ cantidad: 2, unidadSnapshot: snapshot }),
    200,
  );
  assert.throws(() => productUnitSnapshot(p, base, 0.5));
  const choices = productUnitChoices(
    {
      id: base,
      nombre: "Arroz",
      precio: 10,
      codigoBarras: "A",
      unidadNombre: "Libra",
    },
    [
      {
        id,
        nombre: p.nombre,
        precio_venta: "800",
        activa: true,
        es_venta: true,
        version: 1,
      },
    ],
  );
  assert.equal(choices.length, 2);
  assert.equal(choices[0].nombre, "Arroz · Libra");
  assert.equal(choices[1].precio, 800);
  assert.equal(choices[0].id, choices[1].id);
  const draft = posOfferDraft(base, null, [
    { producto: { ...choices[1], impuestoTasa: 0 }, cantidad: 2, descuento: 0 },
  ]);
  assert.equal(draft.unitProtocol, 1);
  assert.equal(draft.items[0].presentacionId, id);
  assert.equal(draft.items[0].cantidad, 2);
  assert.equal(draft.items[0].precioUnitario, 800);
  assert.equal(productUnitOperationType("venta_unidades_v1"), "venta");
  assert.equal(productUnitOperationType("compra_unidades_v1"), "compra");
  assert.equal(productUnitOperationType("venta"), "venta");
});
