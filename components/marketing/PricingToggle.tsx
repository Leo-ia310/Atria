"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import {
  CICLOS_FACTURACION,
  ETIQUETAS_CICLO,
  DESCUENTO_TRIMESTRAL_PORCENTAJE,
  type CicloFacturacion,
  DESCUENTO_SEMESTRAL_PORCENTAJE,
  DIAS_TRIAL_PLAN_PAGO,
  PLANES_ARRAY,
  descripcionTotalAnualPlan,
  precioMensualizadoPlan,
} from "@/lib/pricing";
import { VENTAJAS_POR_PLAN } from "@/lib/marketing/planBenefits";
import { cn } from "@/lib/utils";

export function PricingToggle() {
  const [ciclo, setCiclo] = useState<CicloFacturacion>("mensual");

  return (
    <div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div className="inline-flex flex-wrap justify-center rounded-full border border-white/15 bg-[#1b0d31]/90 p-1">
          {CICLOS_FACTURACION.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCiclo(c)}
              className={cn(
                "rounded-full px-5 py-1.5 text-[13px] transition",
                ciclo === c
                  ? "bg-[linear-gradient(135deg,#7c3aed,#2563eb)] font-medium text-white shadow-[0_6px_18px_rgba(124,58,237,0.4)]"
                  : "text-white/60 hover:text-white",
              )}
            >
              {ETIQUETAS_CICLO[c]}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-1">
          {ciclo === "anual" && (
            <span className="rounded-full bg-[#052e1b] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#34d399]">
              Hasta $269 de descuento
            </span>
          )}
          {ciclo === "trimestral" && (
            <span className="text-[12px] text-white">
              Ahorra {DESCUENTO_TRIMESTRAL_PORCENTAJE}%
            </span>
          )}
          {ciclo === "semestral" && (
            <span className="rounded-full bg-[#052e1b] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#34d399]">
              Ahorra {DESCUENTO_SEMESTRAL_PORCENTAJE}%
            </span>
          )}
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        {PLANES_ARRAY.map((p) => {
          const precio = precioMensualizadoPlan(p, ciclo);
          const ventajas = VENTAJAS_POR_PLAN[p.id] ?? [];
          return (
            <div
              key={p.id}
              className={cn(
                "arca-gradborder h-full transition-transform duration-500",
                p.destacado && "fast md:scale-105",
              )}
            >
              <div
                className={cn(
                  "flex h-full flex-col p-7",
                  p.destacado
                    ? "bg-[linear-gradient(165deg,#241145,#160a2b)] shadow-[0_20px_60px_rgba(124,58,237,0.35)]"
                    : "bg-[linear-gradient(165deg,#180d2b,#120820)]",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[18px] font-semibold text-white">{p.nombre}</h3>
                  <div className="flex items-center gap-1.5">
                    {p.id !== "demo" && (
                      <span className="inline-flex items-center rounded-full bg-[#052e1b] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#34d399]">
                        {DIAS_TRIAL_PLAN_PAGO} dias gratis
                      </span>
                    )}
                    {p.destacado && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[linear-gradient(135deg,#7c3aed,#2563eb)] px-2.5 py-1 text-[11px] font-semibold text-white">
                        <Sparkles size={11} /> Popular
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-1 text-[13px] text-white/55">{p.descripcionCorta}</p>

                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-[44px] font-bold leading-none text-white">
                    ${precio === 0 ? "0" : precio.toFixed(2)}
                  </span>
                  <span className="text-[13px] text-white/50">
                    {precio === 0 ? "/siempre" : "/mes"}
                  </span>
                </div>
                <p className="mt-1 text-[12px] font-medium text-white/60">
                  {descripcionTotalAnualPlan(p, ciclo)}
                </p>
                {ciclo === "anual" && p.id === "enterprise" && (
                  <div className="mt-2.5 inline-flex items-center gap-1.5 self-start rounded-full border border-[#34d399]/30 bg-[#052e1b] px-3 py-1 text-[11px] font-semibold text-[#34d399]">
                    <Sparkles size={11} />
                    <span>269 dólares de descuento</span>
                  </div>
                )}
                {ciclo === "anual" && p.precioAnual > 0 && (
                  <p className="mt-1 text-[12px] text-white/45">
                    {DIAS_TRIAL_PLAN_PAGO} dias gratis. Luego facturado anual: $
                    {p.precioAnual.toFixed(2)}
                  </p>
                )}
                {ciclo === "trimestral" && p.precioTrimestral > 0 && (
                  <p className="mt-1 text-[12px] text-white/45">
                    {DIAS_TRIAL_PLAN_PAGO} dias gratis. Luego facturado trimestral: $
                    {p.precioTrimestral.toFixed(2)}
                  </p>
                )}
                {ciclo === "semestral" && p.precioSemestral > 0 && (
                  <p className="mt-1 text-[12px] text-white/45">
                    {DIAS_TRIAL_PLAN_PAGO} dias gratis. Luego facturado semestral: $
                    {p.precioSemestral.toFixed(2)}
                  </p>
                )}
                {ciclo === "mensual" && p.precioMensual > 0 && (
                  <p className="mt-1 text-[12px] text-white/45">Sin contrato a largo plazo</p>
                )}

                <Link
                  href={`/registro?plan=${p.id}&ciclo=${ciclo}`}
                  className={cn(
                    "arca-btn arca-btn-lg mt-6 w-full justify-center transition hover:-translate-y-0.5",
                    p.destacado
                      ? "bg-white text-[#160827] hover:bg-[#efe7ff]"
                      : "border border-white/20 bg-white/5 text-white hover:bg-white/12",
                  )}
                >
                  {p.id === "demo" ? "Explorar Demo" : `Probar ${p.nombre} gratis`}
                </Link>

                <ul className="mt-6 space-y-2.5 text-[13px]">
                  {ventajas.map((v) => (
                    <li key={v} className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-[#052e1b]">
                        <Check size={11} className="text-[#34d399]" />
                      </span>
                      <span className="text-white/70">{v}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
