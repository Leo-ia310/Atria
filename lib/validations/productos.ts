import { z } from "zod";
import {configurePresentationSchema} from "../product-units";

export const productoSchema = z
  .object({
    sku: z.string().trim().max(50).optional().or(z.literal("")),
    codigoBarras: z.string().max(50).optional().or(z.literal("")),
    nombre: z.string().min(2, "Mínimo 2 caracteres").max(200),
    descripcion: z.string().max(500).optional().or(z.literal("")),
    tipo: z.enum(["simple", "kit", "servicio", "combo"]).default("simple"),
    categoriaId: z.guid().optional().or(z.literal("")),
    marcaId: z.guid().optional().or(z.literal("")),
    unidadBaseId: z.guid().optional().or(z.literal("")),
    presentaciones: z.array(configurePresentationSchema).max(50).optional(),
    impuestoId: z.guid().optional().or(z.literal("")),
    productoFiscalCodigo: z.string().trim().min(1).max(80).default("GENERAL_TAXABLE"),
    precioBase: z.coerce.number().min(0, "No puede ser negativo"),
    costoPromedio: z.coerce.number().min(0).default(0),
    stockMinimo: z.coerce.number().min(0).default(0),
    stockMaximo: z.coerce.number().min(0).optional(),
    metodoCosteo: z.enum(["promedio", "fifo"]).default("promedio"),
    manejaLotes: z.boolean().default(false),
    manejaSeries: z.boolean().default(false),
    fechaVencimiento: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida")
      .optional()
      .or(z.literal("")),
  })
  .refine(
    (d) =>
      d.stockMaximo == null ||
      d.stockMaximo === 0 ||
      d.stockMinimo <= d.stockMaximo,
    {
      message: "El stock mínimo no puede ser mayor que el stock máximo",
      path: ["stockMaximo"],
    },
  );

export const crearMarcaSchema = z.object({
  nombre: z.string().min(1, "Nombre requerido").max(80),
});

export const crearCategoriaSchema = z.object({
  nombre: z.string().min(1, "Nombre requerido").max(80),
});

export const productoImportadoSchema = z.object({
  fila: z.coerce.number().int().min(1),
  sku: z.string().trim().min(1, "SKU requerido").max(50),
  codigoBarras: z.string().trim().max(50).optional().or(z.literal("")),
  nombre: z.string().trim().min(1, "Nombre requerido").max(200),
  descripcion: z.string().trim().max(500).optional().or(z.literal("")),
  precioBase: z.coerce.number().min(0).default(0),
  costoPromedio: z.coerce.number().min(0).default(0),
  stockMinimo: z.coerce.number().min(0).default(0),
  stockMaximo: z.coerce.number().min(0).optional(),
  existenciaInicial: z.coerce.number().min(0).default(0),
  advertencias: z
    .array(
      z.object({
        campo: z.string().trim().min(1).max(60),
        mensaje: z.string().trim().min(1).max(240),
        valorOriginal: z.string().trim().max(240).optional(),
      }),
    )
    .default([]),
});

export const importarProductosSchema = z.object({
  filas: z
    .array(productoImportadoSchema)
    .min(1, "No hay productos validos")
    .max(5000, "El archivo admite hasta 5,000 productos por carga"),
});

export const entradaInventarioLectorSchema = z.object({
  productoId: z.guid("Producto invalido"),
  almacenId: z.guid("Almacen invalido"),
  codigoBarras: z.string().trim().max(80),
  cantidad: z.coerce.number().positive("La cantidad debe ser mayor que cero"),
  fechaVencimiento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha invalida")
    .optional()
    .or(z.literal("")),
  precioBase: z.coerce.number().min(0, "El precio no puede ser negativo"),
  costoPromedio: z.coerce.number().min(0, "El costo no puede ser negativo"),
});

export const compraRapidaInventarioLectorSchema = z.object({
  productoId: z.guid("Producto invalido"),
  almacenId: z.guid("Almacen invalido"),
  proveedorId: z.guid("Proveedor invalido"),
  codigoBarras: z.string().trim().min(1, "Codigo de barras requerido").max(80),
  cantidad: z.coerce.number().positive("La cantidad debe ser mayor que cero"),
  costoUnitario: z.coerce.number().min(0, "El costo no puede ser negativo"),
});

export type ProductoInput = z.infer<typeof productoSchema>;
export type ProductoImportadoInput = z.infer<typeof productoImportadoSchema>;
export type ImportarProductosInput = z.infer<typeof importarProductosSchema>;
export type EntradaInventarioLectorInput = z.infer<
  typeof entradaInventarioLectorSchema
>;
export type CompraRapidaInventarioLectorInput = z.infer<
  typeof compraRapidaInventarioLectorSchema
>;
