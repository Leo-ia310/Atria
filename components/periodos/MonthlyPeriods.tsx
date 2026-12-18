"use client";
import {useRouter} from 'next/navigation';
import {PeriodManager,type ManagedPeriod} from './PeriodManager';
import {crearPeriodo,cerrarPeriodo,reabrirPeriodo} from '../../lib/actions/periodos';
export function MonthlyPeriods({periods,zone,canManage}:{periods:ManagedPeriod[];zone?:string;canManage:boolean}){
  const router=useRouter();
  return <PeriodManager periods={periods} zone={zone} canManage={canManage} onCreate={async value=>{const result=await crearPeriodo(value);if(result.ok)router.refresh();return result;}} onState={async(id,state)=>{const result=await (state==='abierto'?reabrirPeriodo:cerrarPeriodo)({periodoId:id});if(result.ok)router.refresh();return result;}}/>;
}
