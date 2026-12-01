import {z} from "zod";
import {posMoney} from "./pos-money";
/** Validate entered settlement amounts; quantities and unit costs keep their own precision. */
export const paymentAmountSchema=z.union([
  z.string().trim().regex(/^\d+(?:[.,]\d{1,2})?$/,"Usa un máximo de dos decimales.").transform(v=>Number(v.replace(",","."))),
  z.number().finite().refine(value=>Math.abs(value*100-Math.round(value*100))<=Number.EPSILON*Math.max(1,Math.abs(value*100))*4,"Usa un máximo de dos decimales."),
]).pipe(z.number().finite().min(0).max(999999999)).transform(posMoney);

export function remainingAfterPayment(balance:number,amount:number):number{
  paymentAmountSchema.parse(amount);
  if(amount<=0)throw new Error("El importe debe ser mayor a cero.");
  const before=Math.round(balance*10000),paid=Math.round(amount*10000);
  if(!Number.isSafeInteger(before)||before<0||paid>before)throw new Error("El importe supera el saldo pendiente.");
  return (before-paid)/10000;
}
