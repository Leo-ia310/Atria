import {sql} from 'drizzle-orm';
import {z} from 'zod';
import {dbConEmpresa} from './db';
import {executeBusinessAction,revalidateBusinessPath} from './business-action';
import {businessEventDate,currentBusinessContext} from './business-context';
import {validarAccion} from './server-access';
import type {SessionUser} from './actions/session-helpers';

/** Append a signed delta; never replace stock with a device's cached balance. */
export async function applyInventoryAdjustment(user:SessionUser,input:unknown){
 return executeBusinessAction(user,async()=>{
  const access=await validarAccion(user,{modulo:'inventario',permisos:'inventario.ajustar'});if(!access.ok)return access;
  const value=z.object({id:z.guid(),productoId:z.guid(),almacenId:z.guid(),cantidad:z.number().finite().min(-1e9).max(1e9).refine(v=>v!==0&&Math.abs(v*10000-Math.round(v*10000))<0.00001,'Cantidad no válida.'),motivo:z.string().trim().min(3).max(300)}).parse(input);
  return dbConEmpresa(user.empresaId,async tx=>{
   const [scope]=await tx.execute(sql`select a.sucursal_id,p.costo_promedio,p.tipo from productos p join almacenes a on a.empresa_id=p.empresa_id
    where p.id=${value.productoId}::uuid and p.empresa_id=${user.empresaId}::uuid and p.activo and p.eliminado_en is null
     and a.id=${value.almacenId}::uuid and a.activo for update of p`);
   if(!scope||scope.tipo==='servicio')return {ok:false as const,error:'Producto o almacén no disponible para movimientos.'};
   const branches=currentBusinessContext()?.sucursalIds;
   if(branches?.length&&!branches.includes(String(scope.sucursal_id)))return {ok:false as const,error:'Sucursal no autorizada.'};
   const [previous]=await tx.execute(sql`select id,producto_id,almacen_id,cantidad from movimientos_inventario where id=${value.id}::uuid and empresa_id=${user.empresaId}::uuid`);
   if(previous){if(previous.producto_id!==value.productoId||previous.almacen_id!==value.almacenId||Number(previous.cantidad)!==value.cantidad)return {ok:false as const,error:'La identidad corresponde a otro movimiento.'};return {ok:true as const,id:value.id};}
   const [stock]=await tx.execute(sql`select id,cantidad from existencias where empresa_id=${user.empresaId}::uuid and producto_id=${value.productoId}::uuid and almacen_id=${value.almacenId}::uuid and lote_id is null for update`);
   if(value.cantidad<0&&(!stock||Number(stock.cantidad)+value.cantidad<0))return {ok:false as const,error:'Stock sin lote insuficiente. Las existencias con lote requieren su gestión específica.'};
   if(stock)await tx.execute(sql`update existencias set cantidad=cantidad+${value.cantidad},actualizado_en=now() where id=${stock.id}::uuid and empresa_id=${user.empresaId}::uuid`);
   else await tx.execute(sql`insert into existencias(empresa_id,producto_id,almacen_id,cantidad) values(${user.empresaId}::uuid,${value.productoId}::uuid,${value.almacenId}::uuid,${value.cantidad})`);
   await tx.execute(sql`insert into movimientos_inventario(id,empresa_id,producto_id,almacen_id,tipo,cantidad,costo_unitario,referencia_tabla,referencia_id,notas,usuario_id,creado_en)
    values(${value.id}::uuid,${user.empresaId}::uuid,${value.productoId}::uuid,${value.almacenId}::uuid,${value.cantidad>0?'ajuste_entrada':'ajuste_salida'}::movimiento_inventario_tipo,${value.cantidad},${scope.costo_promedio},'inventario_ajustes',${value.id}::uuid,${value.motivo},${user.id}::uuid,${businessEventDate().toISOString()}::timestamptz)`);
   revalidateBusinessPath('/inventario');return {ok:true as const,id:value.id};
  });
 });
}
