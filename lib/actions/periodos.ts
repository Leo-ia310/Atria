"use server";

import { executeBusinessAction,revalidateBusinessPath } from "@/lib/business-action";
import { and, eq } from "drizzle-orm";
import { dbConEmpresa } from "@/lib/db";
import { periodosContables,configuraciones,auditoria,empresas } from "@/lib/db/schema";
import {openCurrentPeriod} from '../period-automation';
import {PERIOD_AUTOMATION_KEY,periodAutomationSchema} from "../period-automation-policy";
import {fechaISOEnZona} from "../dates";
import { requireSession } from "./session-helpers";
import { crearPeriodoSchema, periodoIdSchema } from "@/lib/validations/periodos";
import { validarAccion } from "@/lib/server-access";

export async function guardarAutomatizacionPeriodos(input:unknown){
  const user=await requireSession();
  return executeBusinessAction(user,async()=>{
    const access=await validarAccion(user,{modulo:"contabilidad",permisos:"contabilidad.cerrar_periodo"});if(!access.ok)return access;
    const parsed=periodAutomationSchema.safeParse(input);if(!parsed.success)return {ok:false as const,error:"Revisa los días de aviso y de gracia."};
    await dbConEmpresa(user.empresaId,async tx=>{
      const [company]=await tx.select({zone:empresas.zonaHoraria}).from(empresas).where(eq(empresas.id,user.empresaId));
      const zone=company?.zone??'America/Managua';
      const [old]=await tx.select().from(configuraciones).where(and(eq(configuraciones.empresaId,user.empresaId),eq(configuraciones.clave,PERIOD_AUTOMATION_KEY))).for("update");
      const previous=old?.valor as Record<string,unknown>|undefined;
      const today=fechaISOEnZona(new Date(),zone);
      const valor={...parsed.data,desdeMes:(!previous?.cerrarAutomaticamente&&parsed.data.cerrarAutomaticamente)?`${today.slice(0,7)}-01`:previous?.desdeMes??`${today.slice(0,7)}-01`};
      await tx.insert(configuraciones).values({empresaId:user.empresaId,clave:PERIOD_AUTOMATION_KEY,valor}).onConflictDoUpdate({target:[configuraciones.empresaId,configuraciones.clave],set:{valor,actualizadoEn:new Date()}});
      await tx.insert(auditoria).values({empresaId:user.empresaId,usuarioId:user.id,accion:"periodo.configurar_automatizacion",tabla:"configuraciones",registroId:PERIOD_AUTOMATION_KEY,datosAntes:old?.valor,datosDespues:valor});
      if(parsed.data.abrirAutomaticamente)await openCurrentPeriod(tx,user.empresaId,zone,new Date(),user.id);
    });revalidateBusinessPath("/","layout");return {ok:true as const};
  });
}

function fechasPeriodo(anio: number, mes: number): { fechaInicio: string; fechaFin: string } {
  // UTC to avoid timezone-shifted days
  const inicio = new Date(Date.UTC(anio, mes - 1, 1));
  const fin = new Date(Date.UTC(anio, mes, 0)); // day-0 of next month = last day of this month
  return {
    fechaInicio: inicio.toISOString().slice(0, 10),
    fechaFin: fin.toISOString().slice(0, 10),
  };
}

export async function crearPeriodo(data: unknown) {
  return executeBusinessAction(await requireSession(),()=>crearPeriodoBusiness(data));
}
async function crearPeriodoBusiness(data: unknown) {
  const user = await requireSession();
  const acceso = await validarAccion(user, {
    modulo: "contabilidad",
    permisos: "contabilidad.cerrar_periodo",
  });
  if (!acceso.ok) return acceso;
  const parsed = crearPeriodoSchema.safeParse(data);
  if (!parsed.success) return { ok: false as const, error: "Datos inválidos" };

  const { anio, mes } = parsed.data;

  const [existente] = await dbConEmpresa(user.empresaId, (tx) =>
    tx
      .select({ id: periodosContables.id })
      .from(periodosContables)
      .where(
        and(
          eq(periodosContables.empresaId, user.empresaId),
          eq(periodosContables.anio, anio),
          eq(periodosContables.mes, mes),
        ),
      )
      .limit(1),
  );

  if (existente) return { ok: false as const, error: "Ya existe un período para ese mes" };

  const { fechaInicio, fechaFin } = fechasPeriodo(anio, mes);

  const [nuevo] = await dbConEmpresa(user.empresaId, async (tx) => {
    const inserted=await tx
      .insert(periodosContables)
      .values({
        empresaId: user.empresaId,
        anio,
        mes,
        fechaInicio,
        fechaFin,
        estado: "abierto",
      })
      .returning();
    await tx.insert(auditoria).values({empresaId:user.empresaId,usuarioId:user.id,accion:'periodo.crear',tabla:'periodos_contables',registroId:inserted[0].id,datosDespues:inserted[0]});
    return inserted;
  });

  revalidateBusinessPath('/', 'layout');

  return { ok: true as const, id: nuevo.id };
}

export async function cerrarPeriodo(data: unknown) {
  return executeBusinessAction(await requireSession(),()=>cerrarPeriodoBusiness(data));
}
async function cerrarPeriodoBusiness(data: unknown) {
  const user = await requireSession();
  const acceso = await validarAccion(user, {
    modulo: "contabilidad",
    permisos: "contabilidad.cerrar_periodo",
  });
  if (!acceso.ok) return acceso;
  const parsed = periodoIdSchema.safeParse(data);
  if (!parsed.success) return { ok: false as const, error: "Datos inválidos" };

  const { periodoId } = parsed.data;

  const [periodo] = await dbConEmpresa(user.empresaId, (tx) =>
    tx
      .select()
      .from(periodosContables)
      .where(
        and(
          eq(periodosContables.id, periodoId),
          eq(periodosContables.empresaId, user.empresaId),
        ),
      )
      .limit(1),
  );

  if (!periodo) return { ok: false as const, error: "Período no encontrado" };
  if (periodo.estado === "cerrado") return { ok: false as const, error: "El período ya está cerrado" };

  await dbConEmpresa(user.empresaId, async (tx) => {
    const [updated]=await tx
      .update(periodosContables)
      .set({ estado: "cerrado", cerradoEn: new Date(), cerradoPor: user.id })
      .where(and(eq(periodosContables.id, periodoId),eq(periodosContables.empresaId,user.empresaId))).returning();
    await tx.insert(auditoria).values({empresaId:user.empresaId,usuarioId:user.id,accion:'periodo.cerrar',tabla:'periodos_contables',registroId:periodoId,datosAntes:periodo,datosDespues:updated});
  });
  revalidateBusinessPath('/', 'layout');

  return { ok: true as const };
}

export async function reabrirPeriodo(data: unknown) {
  return executeBusinessAction(await requireSession(),()=>reabrirPeriodoBusiness(data));
}
async function reabrirPeriodoBusiness(data: unknown) {
  const user = await requireSession();
  const acceso = await validarAccion(user, {
    modulo: "contabilidad",
    permisos: "contabilidad.cerrar_periodo",
  });
  if (!acceso.ok) return acceso;
  const parsed = periodoIdSchema.safeParse(data);
  if (!parsed.success) return { ok: false as const, error: "Datos inválidos" };

  const { periodoId } = parsed.data;

  const [periodo] = await dbConEmpresa(user.empresaId, (tx) =>
    tx
      .select()
      .from(periodosContables)
      .where(
        and(
          eq(periodosContables.id, periodoId),
          eq(periodosContables.empresaId, user.empresaId),
        ),
      )
      .limit(1),
  );

  if (!periodo) return { ok: false as const, error: "Período no encontrado" };
  if (periodo.estado === "abierto") return { ok: false as const, error: "El período ya está abierto" };

  await dbConEmpresa(user.empresaId, async (tx) => {
    const [updated]=await tx
      .update(periodosContables)
      .set({ estado: "abierto", cerradoEn: null, cerradoPor: null })
      .where(and(eq(periodosContables.id, periodoId),eq(periodosContables.empresaId,user.empresaId))).returning();
    await tx.insert(auditoria).values({empresaId:user.empresaId,usuarioId:user.id,accion:'periodo.reabrir',tabla:'periodos_contables',registroId:periodoId,datosAntes:periodo,datosDespues:updated});
  });
  revalidateBusinessPath('/', 'layout');

  return { ok: true as const };
}
