import { z } from "zod";
import {paymentAmountSchema} from "../payment-amount";

export const crearCajaSchema = z.object({
  nombre: z.string().min(2, "Nombre requerido").max(100),
  codigo: z.string().min(1, "Codigo requerido").max(20),
  sucursalId: z.guid("Selecciona una sucursal"),
});

export const abrirSesionSchema = z.object({
  cajaId: z.guid("Selecciona una caja"),
  montoInicial: paymentAmountSchema,
});

export const cerrarSesionSchema = z.object({
  attemptId:z.guid().optional(),
  sesionId: z.guid(),
  montoFinalReal: paymentAmountSchema,
  esperadoLocal: z.coerce.number().finite().optional(),
  notas: z.string().max(300).optional().or(z.literal("")),
});
