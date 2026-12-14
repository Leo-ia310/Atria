import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  PLANES,
  CICLOS_FACTURACION,
  importePeriodoPlan,
  precioMensualizadoPlan,
  totalAnualPlan,
} from "../../lib/pricing";
import { finPeriodo } from "../../lib/suscripciones/periodos";
import { reciboPagoHtml, reciboPagoTexto } from "../../lib/email/templates/recibo-pago";
import type { ReciboData } from "../../lib/pagos/recibo";
import { registroPlanSchema } from "../../lib/validations/auth";

describe("facturación trimestral", () => {
  it("cobra el trimestre completo con 5% de descuento y calcula el equivalente anual", () => {
    for (const [id, total, mensual, anual] of [
      ["pro", 57, 19, 228],
      ["enterprise", 253.65, 84.55, 1014.6],
    ] as const) {
      assert.equal(importePeriodoPlan(PLANES[id], "trimestral"), total);
      assert.equal(precioMensualizadoPlan(PLANES[id], "trimestral"), mensual);
      assert.equal(totalAnualPlan(PLANES[id], "trimestral"), anual);
    }
    assert.equal(importePeriodoPlan(PLANES.demo, "trimestral"), 0);
  });
  it("conserva los importes de los ciclos existentes", () => {
    assert.deepEqual(
      ["mensual", "semestral", "anual"].map((c) =>
        importePeriodoPlan(PLANES.pro, c as (typeof CICLOS_FACTURACION)[number]),
      ),
      [20, 108, 204],
    );
    assert.deepEqual(
      ["mensual", "semestral", "anual"].map((c) =>
        importePeriodoPlan(PLANES.enterprise, c as (typeof CICLOS_FACTURACION)[number]),
      ),
      [89, 480.6, 800],
    );
  });
  it("acepta trimestral en el registro y rechaza ciclos desconocidos", () => {
    assert.equal(
      registroPlanSchema.parse({ planId: "pro", ciclo: "trimestral" }).ciclo,
      "trimestral",
    );
    assert.equal(registroPlanSchema.safeParse({ planId: "pro", ciclo: "semanal" }).success, false);
  });
  it("otorga tres meses y limita el día al último disponible sin modificar el inicio", () => {
    const inicio = new Date(2026, 0, 31, 10, 15);
    const fin = finPeriodo(inicio, "pro", "trimestral");
    assert.equal(fin.getFullYear(), 2026);
    assert.equal(fin.getMonth(), 3);
    assert.equal(fin.getDate(), 30);
    assert.equal(fin.getHours(), 10);
    assert.equal(inicio.getMonth(), 0);
    assert.equal(inicio.getDate(), 31);
    const febrero = finPeriodo(new Date(2027, 10, 30), "enterprise", "trimestral");
    assert.equal(febrero.getMonth(), 1);
    assert.equal(febrero.getDate(), 29);
  });
});

it("identifica el trimestre y el importe real en el recibo y correo", () => {
  const recibo: ReciboData = {
    numeroRecibo: "ARCA-TEST",
    fechaISO: "2026-12-14T12:00:00Z",
    empresaNombre: "Empresa de prueba",
    planNombre: "Enterprise",
    ciclo: "trimestral",
    monto: 253.65,
    moneda: "USD",
    metodoPago: "transferencia",
    pagadorNombre: "Prueba",
    pagadorEmail: null,
    ordenId: "TEST",
    vigenteHastaISO: "2027-03-14T12:00:00Z",
  };
  for (const contenido of [reciboPagoHtml(recibo), reciboPagoTexto(recibo)]) {
    assert.match(contenido, /Trimestral/);
    assert.match(contenido, /253\.65/);
  }
});
