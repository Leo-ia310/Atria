import {and,eq,inArray,sql} from "drizzle-orm";
import type {Tx,db} from "./db";
import {existencias,almacenes} from "./db/schema";
/** Listing and detail must use the same active warehouses and selected branch scope. */
export function inventoryStockQuery(tx:Tx|typeof db,empresaId:string,branches:string[]|null,productId?:string){
  return tx.select({productoId:existencias.productoId,existencia:sql<string>`COALESCE(SUM(${existencias.cantidad}),0)`})
    .from(existencias).innerJoin(almacenes,eq(almacenes.id,existencias.almacenId))
    .where(and(eq(existencias.empresaId,empresaId),eq(almacenes.empresaId,empresaId),eq(almacenes.activo,true),branches?inArray(almacenes.sucursalId,branches):undefined,productId?eq(existencias.productoId,productId):undefined))
    .groupBy(existencias.productoId);
}
