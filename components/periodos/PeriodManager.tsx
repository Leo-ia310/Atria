"use client";
import {useRef,useState} from 'react';
import {PERIOD_MONTHS,currentPeriodMonth,periodLabel} from '../../lib/period-calendar';
export type ManagedPeriod={id:string;anio:number;mes:number;estado:string;fechaInicio?:string|null;fechaFin?:string|null;asientos?:number};
type Result={ok:boolean;error?:string};
export function PeriodManager({periods,zone,onCreate,onState,canManage=true}:{periods:ManagedPeriod[];zone?:string;onCreate:(value:{anio:number;mes:number})=>Promise<Result>;onState:(id:string,state:'abierto'|'cerrado')=>Promise<Result>;canManage?:boolean}) {
  const current=currentPeriodMonth(zone),active=periods.find(p=>p.anio===current.anio&&p.mes===current.mes);
  const [year,setYear]=useState(String(current.anio)),[month,setMonth]=useState(current.mes),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(false);
  const working=useRef(false);
  async function run(action:()=>Promise<Result>,success:string){
    if(working.current)return;working.current=true;setBusy(true);setMessage('');
    try{const result=await action();setError(!result.ok);setMessage(result.ok?success:result.error??'No se pudo confirmar la operación.');}
    catch{setError(true);setMessage('No se pudo confirmar. Actualiza el listado antes de reintentar.');}
    finally{working.current=false;setBusy(false);}
  }
  function change(period:ManagedPeriod){
    if(!canManage)return;
    const closing=period.estado==='abierto';
    if(!window.confirm(closing?`¿Cerrar ${periodLabel(period)}? Verifica antes las colas de todos los equipos. Las ventas pendientes de este mes no podrán sincronizarse hasta reabrirlo.`:`¿Reabrir ${periodLabel(period)}? Se admitirán operaciones con su fecha original; los documentos existentes no se modificarán.`))return;
    void run(()=>onState(period.id,closing?'cerrado':'abierto'),closing?'Período cerrado.':'Período reabierto.');
  }
  const selectedYear=/^\d{4}$/.test(year)?Number(year):null;
  const validYear=selectedYear!==null&&selectedYear>=2020&&selectedYear<=2100;
  const existing=periods.find(p=>p.anio===selectedYear&&p.mes===month);
  const date=(value?:string|null)=>value?value.slice(0,10).split('-').reverse().join('/'):'—';
  return <section className="space-y-4" aria-label="Gestión mensual de períodos">
    <div className="arca-card flex flex-wrap items-center justify-between gap-3 p-4" role="status">
      <div><h2 className="font-semibold">Mes actual: {periodLabel(current)}</h2><p className="text-small text-[color:var(--color-text-muted)]">{active?active.estado==='abierto'?'Abierto para registrar operaciones.':'Cerrado: las operaciones de este mes requieren reapertura.':'Sin crear: abre este mes para registrar y sincronizar operaciones.'}</p></div>
      {canManage&&active?.estado==='cerrado'&&<button className="arca-btn arca-btn-primary" disabled={busy} onClick={()=>change(active)}>Reabrir mes actual</button>}
      {canManage&&!active&&<button className="arca-btn arca-btn-primary" disabled={busy} onClick={()=>void run(()=>onCreate(current),'Mes actual abierto.')}>Abrir mes actual</button>}
    </div>
    {canManage&&<form className="arca-card flex flex-wrap items-end gap-3 p-4" onSubmit={e=>{e.preventDefault();if(existing||!validYear||selectedYear===null)return;void run(()=>onCreate({anio:selectedYear,mes:month}),'Período creado y abierto.');}}>
      <label className="text-label">Mes<select className="arca-input mt-1" value={month} onChange={e=>setMonth(Number(e.target.value))}>{PERIOD_MONTHS.map((name,i)=><option key={name} value={i+1}>{name}</option>)}</select></label>
      <label className="text-label">Año<input className="arca-input mt-1 w-28" type="number" min={2020} max={2100} step={1} required value={year} onChange={e=>setYear(e.target.value)}/></label>
      <button className="arca-btn arca-btn-secondary" type="submit" disabled={busy||!!existing||!validYear}>Crear y abrir período</button>
      {existing&&<span className="text-small text-[color:var(--color-text-muted)]">Este mes ya existe: {existing.estado}. {existing.estado==='cerrado'?'Puedes reabrirlo en el listado.':''}</span>}
    </form>}
    {message&&<p role={error?'alert':'status'} className={error?'text-[color:var(--color-error)]':'text-small'}>{message}</p>}
    <div className="arca-card overflow-x-auto"><table className="w-full min-w-[620px] text-small"><thead className="border-b border-[color:var(--color-border)] bg-[color:var(--color-surface-2)]"><tr>{['Período','Fechas','Asientos','Estado',...(canManage?['Acciones']:[])].map(h=><th key={h} className="px-4 py-3 text-left">{h}</th>)}</tr></thead><tbody>
      {[...periods].sort((a,b)=>b.anio-a.anio||b.mes-a.mes).map(p=><tr key={p.id} className="border-b border-[color:var(--color-border)] last:border-b-0"><td className="px-4 py-3 font-semibold">{periodLabel(p)}</td><td className="px-4 py-3">{date(p.fechaInicio)} — {date(p.fechaFin)}</td><td className="px-4 py-3">{p.asientos??0}</td><td className="px-4 py-3"><span className={`arca-badge ${p.estado==='abierto'?'arca-badge-success':''}`}>{p.estado==='abierto'?'Abierto':'Cerrado'}</span></td>{canManage&&<td className="px-4 py-3"><button className={`arca-btn arca-btn-sm ${p.estado==='abierto'?'arca-btn-secondary':'arca-btn-primary'}`} disabled={busy} onClick={()=>change(p)}>{p.estado==='abierto'?'Cerrar período':'Reabrir'}</button></td>}</tr>)}
      {!periods.length&&<tr><td colSpan={canManage?5:4} className="p-6 text-center text-[color:var(--color-text-muted)]">Todavía no hay períodos. Abre el mes actual o elige un mes anterior.</td></tr>}
    </tbody></table></div>
    <p className="text-small text-[color:var(--color-text-muted)]">Los períodos son de toda la empresa. Puedes mantener meses distintos abiertos para registros atrasados; el mismo mes no se duplica. La automatización se configura por separado.</p>
  </section>;
}
