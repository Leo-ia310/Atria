"use client";
import {useState} from "react";
import {periodAutomationSchema,type PeriodAutomationPolicy} from "../../lib/period-automation-policy";
export function PeriodAutomationForm({defaults,save}:{defaults:unknown;save:(input:PeriodAutomationPolicy)=>Promise<{ok:boolean;error?:string}>}){
  const [value,setValue]=useState(()=>{const p=periodAutomationSchema.safeParse(defaults??{});return p.success?p.data:periodAutomationSchema.parse({});});
  const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
  return <form className="arca-card space-y-5 p-5" onSubmit={async e=>{e.preventDefault();const p=periodAutomationSchema.safeParse(value);if(!p.success){setMessage("Revisa los días configurados.");return;}setBusy(true);try{const r=await save(p.data);setMessage(r.ok?"Configuración guardada.":r.error??"No se pudo guardar.");}catch{setMessage("No se pudo confirmar el cambio. Revisa la configuración antes de reintentar.");}finally{setBusy(false);}}}>
    <h2 className="text-base font-semibold">Automatización de períodos</h2>
    <p className="text-small text-[color:var(--color-text-muted)]">Al guardar con apertura automática, se crea el mes actual si falta. Después la automatización se ejecuta diariamente en ARCA Cloud. Los meses anteriores a su activación se conservan. No reabre períodos cerrados.</p>
    {([["abrirAutomaticamente","Abrir automáticamente el período del mes"],["cerrarAutomaticamente","Cerrar automáticamente al finalizar el plazo de gracia"],["avisarFinMes","Avisar cuando se acerque el fin de mes"]] as const).map(([key,label])=><label key={key} className="flex items-center gap-3 text-small"><input type="checkbox" checked={value[key]} onChange={e=>setValue({...value,[key]:e.target.checked})}/>{label}</label>)}
    <div className="grid gap-4 sm:grid-cols-2">{([["diasAviso","Días de anticipación del aviso",15],["diasGraciaCierre","Días de gracia después de finalizar el mes",31]] as const).map(([key,label,max])=><label key={key} className="text-label">{label}<input className="arca-input mt-2" type="number" min="1" max={max} step="1" value={value[key]} onChange={e=>setValue({...value,[key]:Number(e.target.value)})}/></label>)}</div>
    <p className="rounded-lg border border-[color:var(--color-border)] p-3 text-small">El cierre se pospone si hay asientos pendientes, turnos abiertos o conciliaciones pendientes. Con equipos Desktop autorizados, un supervisor debe verificar sus colas y realizar el cierre: Cloud no puede conocer las operaciones de un equipo desconectado.</p>
    <p className="text-small text-[color:var(--color-text-muted)]">Puedes mantener meses distintos abiertos para completar registros atrasados. No se permite duplicar el mismo mes.</p>
    {message&&<p role="status">{message}</p>}<button type="submit" disabled={busy} className="arca-btn arca-btn-primary">{busy?"Guardando…":"Guardar configuración"}</button>
  </form>;
}
