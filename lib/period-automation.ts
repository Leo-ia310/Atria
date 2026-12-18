import {and,eq,sql} from "drizzle-orm";
import {dbConEmpresa,dbSuperAdmin,type Tx} from "./db";
import {configuraciones,periodosContables,auditoria} from "./db/schema";
import {fechaISOEnZona,sumarDiasISO} from "./dates";
import {PERIOD_AUTOMATION_KEY,periodAutomationSchema} from "./period-automation-policy";

export async function getPeriodAutomation(empresaId:string){
  const [row]=await dbConEmpresa(empresaId,tx=>tx.select({valor:configuraciones.valor}).from(configuraciones).where(and(eq(configuraciones.empresaId,empresaId),eq(configuraciones.clave,PERIOD_AUTOMATION_KEY))));
  const parsed=periodAutomationSchema.safeParse(row?.valor??{});
  return parsed.success?parsed.data:periodAutomationSchema.parse({});
}

/** Only creates the current month; conflicts never reopen a closed period. */
export async function openCurrentPeriod(tx:Pick<Tx,'insert'>,empresaId:string,zone='America/Managua',now=new Date(),userId:string|null=null){
  const today=fechaISOEnZona(now,zone),[year,month]=today.split('-').map(Number);
  const inserted=await tx.insert(periodosContables).values({empresaId,anio:year,mes:month,fechaInicio:`${today.slice(0,7)}-01`,fechaFin:new Date(Date.UTC(year,month,0)).toISOString().slice(0,10),estado:'abierto'}).onConflictDoNothing().returning();
  if(inserted[0])await tx.insert(auditoria).values({empresaId,usuarioId:userId,accion:'periodo.apertura_automatica',tabla:'periodos_contables',registroId:inserted[0].id,datosDespues:inserted[0]});
  return inserted[0];
}

export async function periodCloseBlockers(tx:Tx,empresaId:string,end:string,zone="America/Managua"):Promise<string[]>{
  const rows=await tx.execute(sql`select
    exists(select 1 from asientos_contables a where a.empresa_id=${empresaId}::uuid and a.fecha<=${end}::date and (a.estado='borrador' or (a.estado='registrado' and (a.total_debe<>a.total_haber or a.total_debe<>(select coalesce(sum(p.debe),0) from asiento_partidas p where p.asiento_id=a.id) or a.total_haber<>(select coalesce(sum(p.haber),0) from asiento_partidas p where p.asiento_id=a.id) or not exists(select 1 from asiento_partidas p where p.asiento_id=a.id))))) as asientos,
    exists(select 1 from sesiones_caja s where s.empresa_id=${empresaId}::uuid and s.estado='abierta' and (s.abierta_en at time zone ${zone})<(${end}::date+1)) as cajas`);
  const reasons:string[]=[];
  if(rows[0]?.asientos)reasons.push("Hay asientos pendientes o sin cuadrar.");
  if(rows[0]?.cajas)reasons.push("Hay turnos de caja abiertos del período.");
  const [infra]=await tx.execute(sql`select to_regclass('public.desktop_devices') as devices,to_regclass('public.abast_recepciones') as receipts,to_regclass('public.caja_revisiones') as reviews`);
  if(infra.devices){const [devices]=await tx.execute(sql`select exists(select 1 from desktop_devices where empresa_id=${empresaId}::uuid and revoked_at is null) as active`);if(devices.active)reasons.push("Hay equipos Desktop autorizados: un supervisor debe comprobar sus colas offline antes del cierre.");}
  if(infra.receipts){const [receipts]=await tx.execute(sql`select exists(select 1 from abast_recepciones where empresa_id=${empresaId}::uuid and fecha<=${end}::date and accounting_status='pendiente') as pending`);if(receipts.pending)reasons.push("Hay recepciones con contabilización pendiente.");}
  if(infra.reviews){const [reviews]=await tx.execute(sql`select exists(select 1 from caja_revisiones r join caja_movimientos m on m.id=r.movimiento_id and m.empresa_id=r.empresa_id where r.empresa_id=${empresaId}::uuid and r.resuelta_en is null and (m.ocurrido_en at time zone ${zone})<(${end}::date+1)) as pending`);if(reviews.pending)reasons.push("Hay movimientos de caja pendientes de conciliación.");}
  return reasons;
}

/** Scheduled only in Cloud; uses the same company lock as sales, purchases and manual periods. */
export async function runPeriodAutomation(now=new Date()){
  const tenants=await dbSuperAdmin(tx=>tx.execute(sql`select c.empresa_id,e.zona_horaria from configuraciones c join empresas e on e.id=c.empresa_id where c.clave=${PERIOD_AUTOMATION_KEY}`));
  const results:Array<{empresaId:string;opened:number;closed:number;blocked:string[];error?:boolean}>=[];
  for(const tenant of tenants){
    const empresaId=String(tenant.empresa_id);
    try{results.push(await dbConEmpresa(empresaId,async tx=>{
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`arca-business:${empresaId}`},0))`);
      const [stored]=await tx.select().from(configuraciones).where(and(eq(configuraciones.empresaId,empresaId),eq(configuraciones.clave,PERIOD_AUTOMATION_KEY))).for("update");
      const parsed=periodAutomationSchema.safeParse(stored?.valor);if(!parsed.success)return {empresaId,opened:0,closed:0,blocked:["Configuración inválida."]};
      const policy=parsed.data,raw=stored.valor as Record<string,unknown>,today=fechaISOEnZona(now,String(tenant.zona_horaria||"America/Managua"));
      const result={empresaId,opened:0,closed:0,blocked:[] as string[]};
      const audit=async(action:string,id:string,data:unknown)=>{await tx.insert(auditoria).values({empresaId,accion:action,tabla:"periodos_contables",registroId:id,datosDespues:data});};
      if(policy.abrirAutomaticamente){
        if(await openCurrentPeriod(tx,empresaId,String(tenant.zona_horaria||'America/Managua'),now))result.opened++;
      }
      // Existing historical months are never opted into a new automation retrospectively.
      if(policy.cerrarAutomaticamente&&typeof raw.desdeMes==="string"){
        const open=await tx.select().from(periodosContables).where(and(eq(periodosContables.empresaId,empresaId),eq(periodosContables.estado,"abierto"))).for("update");
        for(const period of open){
          if(period.fechaInicio<raw.desdeMes||sumarDiasISO(period.fechaFin,policy.diasGraciaCierre)>=today)continue;
          const blocked=await periodCloseBlockers(tx,empresaId,period.fechaFin,String(tenant.zona_horaria||"America/Managua"));
          if(blocked.length){result.blocked.push(...blocked);continue;}
          await tx.update(periodosContables).set({estado:"cerrado",cerradoEn:now,cerradoPor:null}).where(eq(periodosContables.id,period.id));
          await audit("periodo.cierre_automatico",period.id,{fechaFin:period.fechaFin,politica:policy});result.closed++;
        }
      }
      return result;
    }));}catch{results.push({empresaId,opened:0,closed:0,blocked:[],error:true});}
  }
  return results;
}
