import {z} from "zod";
export const PERIOD_AUTOMATION_KEY="periodos_automaticos";
export const periodAutomationSchema=z.object({
  abrirAutomaticamente:z.boolean().default(false),
  cerrarAutomaticamente:z.boolean().default(false),
  avisarFinMes:z.boolean().default(true),
  diasAviso:z.coerce.number().int().min(1).max(15).default(5),
  diasGraciaCierre:z.coerce.number().int().min(1).max(31).default(5),
});
export type PeriodAutomationPolicy=z.output<typeof periodAutomationSchema>;
export function periodAutomationNotice(raw:unknown,today:string){
  const parsed=periodAutomationSchema.safeParse(raw);
  if(!parsed.success||!parsed.data.avisarFinMes)return undefined;
  const [year,month,day]=today.split("-").map(Number),remaining=new Date(Date.UTC(year,month,0)).getUTCDate()-day;
  return remaining<parsed.data.diasAviso?`El mes termina ${remaining===0?"hoy":`en ${remaining} días`}. Revisa y sincroniza tus operaciones antes del cierre contable.`:undefined;
}
