import { z } from "zod";
import {paymentAmountSchema} from "../payment-amount";

export const registrarPagoSchema = z.object({
  sesionCajaId:z.guid().optional(),
  cxpId: z.guid(),
  cuentaFinancieraId: z.guid("Selecciona una cuenta"),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida"),
  monto: paymentAmountSchema.pipe(z.number().positive("El monto debe ser mayor a cero")),
  referencia: z.string().max(100).optional().or(z.literal("")),
  notas: z.string().max(300).optional().or(z.literal("")),
});
