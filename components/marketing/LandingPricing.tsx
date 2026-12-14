"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CICLOS_FACTURACION,
  ETIQUETAS_CICLO,
  DESCUENTO_TRIMESTRAL_PORCENTAJE,
  DESCUENTO_SEMESTRAL_PORCENTAJE,
  DIAS_TRIAL_PLAN_PAGO,
  PLANES_ARRAY,
  descripcionTotalAnualPlan,
  importePeriodoPlan,
  precioMensualizadoPlan,
  type CicloFacturacion,
} from "@/lib/pricing";
import { VENTAJAS_POR_PLAN } from "@/lib/marketing/planBenefits";
import { Icon, type IconName } from "./LandingPreview";

const ICONOS: Record<string, IconName> = { demo: "monitor", pro: "store", enterprise: "bar" };

export function LandingPricing() {
  const [ciclo, setCiclo] = useState<CicloFacturacion>("mensual");
  return (
    <section className="section pricing-section" id="precios">
      <div className="container">
        <div className="pricing-heading">
          <div>
            <span className="kicker">Precios transparentes</span>
            <h2>Un plan para cada etapa.</h2>
          </div>
          <div className="billing-switch" role="group" aria-label="Periodo de facturación">
            {CICLOS_FACTURACION.map((value) => (
              <button
                key={value}
                aria-pressed={ciclo === value}
                className={ciclo === value ? "active" : ""}
                onClick={() => setCiclo(value)}
                type="button"
              >
                {ETIQUETAS_CICLO[value]}
                {value === "trimestral" && <span>-{DESCUENTO_TRIMESTRAL_PORCENTAJE}%</span>}
                {value === "semestral" && <span>-{DESCUENTO_SEMESTRAL_PORCENTAJE}%</span>}
                {value === "anual" && <span>Hasta 25%</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="pricing-grid">
          {PLANES_ARRAY.map((plan) => (
            <article className={`price-card ${plan.id}`} key={plan.id}>
              <div className="plan-top">
                <span className={`plan-icon ${plan.id === "enterprise" ? "dark" : ""}`}>
                  <Icon name={ICONOS[plan.id]} />
                </span>
                <h3>{plan.nombre}</h3>
              </div>
              {plan.id !== "demo" && (
                <div className="plan-badges">
                  <span>{DIAS_TRIAL_PLAN_PAGO} dias gratis</span>
                  {plan.destacado && <span className="popular-badge">Popular</span>}
                </div>
              )}
              <p className="plan-description">{plan.descripcionCorta}</p>
              <div className="price">
                <span>$</span>
                <strong>
                  {plan.id === "demo" ? "0" : precioMensualizadoPlan(plan, ciclo).toFixed(2)}
                </strong>
                <small>{plan.id === "demo" ? "/siempre" : "/mes"}</small>
              </div>
              <p className="annual-equivalent">{descripcionTotalAnualPlan(plan, ciclo)}</p>
              {plan.id !== "demo" && (
                <p className="billing-detail">
                  {ciclo === "mensual"
                    ? "Sin contrato a largo plazo"
                    : `$${importePeriodoPlan(plan, ciclo).toFixed(2)} USD facturados ${ciclo === "trimestral" ? "cada tres meses" : ciclo === "semestral" ? "cada seis meses" : "una vez al año"}`}
                </p>
              )}
              <Link
                className={`button ${plan.id === "demo" ? "button-outline" : plan.id === "pro" ? "button-purple" : "button-dark"}`}
                href={`/registro?plan=${plan.id}&ciclo=${ciclo}`}
              >
                {plan.id === "demo" ? "Explorar Demo" : `Probar ${plan.nombre} gratis`}{" "}
                <Icon name="arrow" size={17} />
              </Link>
              <ul className="feature-list">
                {VENTAJAS_POR_PLAN[plan.id].map((benefit) => (
                  <li key={benefit}>
                    <i>
                      <Icon name="check" size={13} />
                    </i>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <p className="pricing-footnote">
          Todos los precios están expresados en dólares estadounidenses. No hay costo de instalación
          ni contratos forzosos.
        </p>
      </div>
    </section>
  );
}
