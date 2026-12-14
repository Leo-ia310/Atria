import {
  DIAS_TRIAL_PLAN_PAGO,
  DIAS_VIGENCIA_DEMO,
  type CicloFacturacion,
  type PlanId,
} from "@/lib/pricing";

export function finPeriodo(inicio: Date, planId: PlanId, ciclo: CicloFacturacion): Date {
  const fin = new Date(inicio);
  if (planId === "demo") {
    fin.setDate(fin.getDate() + DIAS_VIGENCIA_DEMO);
  } else if (ciclo === "anual") {
    fin.setFullYear(fin.getFullYear() + 1);
  } else if (ciclo === "trimestral") {
    const dia = fin.getDate();
    fin.setDate(1);
    fin.setMonth(fin.getMonth() + 3);
    const ultimoDia = new Date(fin.getFullYear(), fin.getMonth() + 1, 0).getDate();
    fin.setDate(Math.min(dia, ultimoDia));
  } else if (ciclo === "semestral") {
    fin.setMonth(fin.getMonth() + 6);
  } else {
    fin.setMonth(fin.getMonth() + 1);
  }
  return fin;
}

export function finTrialPlanPago(inicio: Date): Date {
  const fin = new Date(inicio);
  fin.setDate(fin.getDate() + DIAS_TRIAL_PLAN_PAGO);
  return fin;
}
