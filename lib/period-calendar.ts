export const PERIOD_MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
export function currentPeriodMonth(zone='America/Managua',now=new Date()) {
  const parts=new Intl.DateTimeFormat('en',{timeZone:zone,year:'numeric',month:'2-digit'}).formatToParts(now);
  return {anio:Number(parts.find(p=>p.type==='year')!.value),mes:Number(parts.find(p=>p.type==='month')!.value)};
}
export function periodLabel(value:{anio:number;mes:number}) {return `${PERIOD_MONTHS[value.mes-1]} ${value.anio}`;}
