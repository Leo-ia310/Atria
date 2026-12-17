import {createHash} from 'node:crypto';
import {and,eq} from 'drizzle-orm';
import {z} from 'zod';
import {dbConEmpresa} from './db';
import {auditoria} from './db/schema';
import type {SessionUser} from './actions/session-helpers';

export const mobileSupportSchema=z.object({
  id:z.guid(),sucursalId:z.guid(),operacionId:z.guid(),documentoId:z.guid(),
  tipo:z.enum(['venta','compra','cliente','sesion_caja','caja_movimiento','inventory_movement_v1','abono_cliente','pago_proveedor']),
  estado:z.enum(['FAILED','CONFLICT']),error:z.string().trim().min(1).max(1500),
  intentos:z.number().int().min(0).max(100000),version:z.string().regex(/^\d+\.\d+\.\d+$/),
}).strict();

export async function saveMobileSupport(user:SessionUser,deviceId:string,branches:string[],input:unknown){
  const data=mobileSupportSchema.parse(input);
  if(!branches.includes(data.sucursalId))throw new Error('Sucursal no autorizada.');
  const safeError=data.error.replace(/(?:bearer\s+\S+|(?:password|contrase[nñ]a|token|secret|api[_-]?key)\s*[:=]\s*\S+)/gi,'[dato protegido]');
  const report={...data,error:safeError,deviceId};
  const fingerprint=createHash('sha256').update(JSON.stringify(report)).digest('hex');
  return dbConEmpresa(user.empresaId,async tx=>{
    await tx.insert(auditoria).values({id:data.id,empresaId:user.empresaId,usuarioId:user.id,accion:'soporte.incidencia',tabla:'mobile_support',registroId:data.operacionId,datosDespues:{...report,fingerprint}}).onConflictDoNothing();
    const [saved]=await tx.select({user:auditoria.usuarioId,data:auditoria.datosDespues}).from(auditoria).where(and(eq(auditoria.id,data.id),eq(auditoria.empresaId,user.empresaId),eq(auditoria.accion,'soporte.incidencia')));
    if(!saved||saved.user!==user.id||(saved.data as {fingerprint?:string})?.fingerprint!==fingerprint)throw new Error('La identidad de la incidencia no coincide.');
    return {ok:true as const,id:data.id};
  });
}
