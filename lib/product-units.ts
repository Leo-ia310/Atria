import { z } from "zod";

/** Exact definitions; gram and millilitre are comparison units, not stock migrations. */
export const PRODUCT_UNITS = [
  { codigo: "UND", nombre: "Unidad", dimension: "conteo", equivalencia: "1" },
  { codigo: "G", nombre: "Gramo", dimension: "peso", equivalencia: "1" },
  {
    codigo: "KG",
    nombre: "Kilogramo",
    dimension: "peso",
    equivalencia: "1000",
  },
  {
    codigo: "LB",
    nombre: "Libra",
    dimension: "peso",
    equivalencia: "453.59237",
  },
  {
    codigo: "QQ100LB",
    nombre: "Quintal de 100 lb",
    dimension: "peso",
    equivalencia: "45359.237",
  },
  {
    codigo: "ML",
    nombre: "Mililitro",
    dimension: "volumen",
    equivalencia: "1",
  },
  { codigo: "LT", nombre: "Litro", dimension: "volumen", equivalencia: "1000" },
  {
    codigo: "GAL_US",
    nombre: "Galón US",
    dimension: "volumen",
    equivalencia: "3785.411784",
  },
] as const;
export type ProductUnitCode = (typeof PRODUCT_UNITS)[number]["codigo"];
export function productUnitOperationType(type: string): string {
  return type === "venta_unidades_v1"
    ? "venta"
    : type === "compra_unidades_v1" || type === "compra_form_v1"
      ? "compra"
      : type;
}
export const productUnitReferenceSchema = z.object({
  id: z.guid(),
  codigo: z.string().min(1).max(80),
  nombre: z.string().min(1).max(200),
});

const decimalSchema = z
  .string()
  .regex(
    /^\d{1,14}(?:\.\d{1,12})?$/,
    "Usa un decimal positivo, sin separador de miles.",
  );
function fraction(value: string): [bigint, bigint] {
  const text = decimalSchema.parse(value),
    [whole, part = ""] = text.split(".");
  return [BigInt(whole + part), 10n ** BigInt(part.length)];
}
function rounded(
  numerator: bigint,
  denominator: bigint,
  places: number,
  max = BigInt(Number.MAX_SAFE_INTEGER),
): string {
  if (denominator <= 0n || numerator < 0n)
    throw Error("Equivalencia inválida.");
  const scale = 10n ** BigInt(places),
    value = (numerator * scale * 2n + denominator) / (2n * denominator);
  if (value > max) throw Error("Cantidad fuera del rango permitido.");
  return `${value / scale}.${(value % scale).toString().padStart(places, "0")}`;
}
export function unitDefinition(code: string) {
  const unit = PRODUCT_UNITS.find((item) => item.codigo === code);
  if (!unit) throw Error("Unidad de medida no reconocida.");
  return unit;
}
/** Quantity stays in the existing stock unit, rounded only at the movement boundary. */
export function convertProductQuantity(
  quantity: string,
  from: string,
  to: string,
): string {
  const source = unitDefinition(from),
    target = unitDefinition(to);
  if (source.dimension !== target.dimension)
    throw Error("No se puede convertir peso, volumen y conteo entre sí.");
  const [q, qd] = fraction(quantity),
    [a, ad] = fraction(source.equivalencia),
    [b, bd] = fraction(target.equivalencia);
  if (q === 0n) throw Error("La cantidad debe ser mayor que cero.");
  const result = rounded(q * a * bd, qd * ad * b, 4);
  if (result === "0.0000")
    throw Error(
      "La cantidad convertida es menor que la precisión del inventario.",
    );
  return result;
}
export function presentationQuantity(quantity: string, factor: string): string {
  const [q, qd] = fraction(quantity),
    [f, fd] = fraction(factor);
  if (q === 0n || f === 0n)
    throw Error("Cantidad y equivalencia deben ser positivas.");
  const result = rounded(q * f, qd * fd, 4);
  if (result === "0.0000")
    throw Error(
      "La cantidad convertida es menor que la precisión del inventario.",
    );
  return result;
}
export function productPresentationFactor(
  amount: string,
  reference: string,
  base: string,
): string {
  const source = unitDefinition(reference),
    target = unitDefinition(base);
  if (source.dimension !== target.dimension)
    throw Error(
      "La presentación y la unidad base tienen dimensiones distintas.",
    );
  const [q, qd] = fraction(amount),
    [a, ad] = fraction(source.equivalencia),
    [b, bd] = fraction(target.equivalencia);
  if (q === 0n) throw Error("La equivalencia debe ser mayor que cero.");
  const result = rounded(q * a * bd, qd * ad * b, 12, 10n ** 26n - 1n);
  if (result === "0.000000000000")
    throw Error("Equivalencia menor que la precisión permitida.");
  return result;
}
export const productPresentationSchema = z.object({
  id: z.guid(),
  unidadId: z.guid(),
  nombre: z.string().trim().min(1).max(100),
  factor: decimalSchema.refine(
    (value) => Number(value) > 0,
    "El factor debe ser mayor que cero.",
  ),
  precio: z.number().finite().min(0).max(1e9),
  codigoBarras: z.string().trim().max(80).nullable().optional(),
  esCompra: z.boolean(),
  esVenta: z.boolean(),
  activa: z.boolean(),
  version: z.number().int().nonnegative(),
  soloEnteros: z.boolean().default(false),
});
export type ProductPresentation = z.infer<typeof productPresentationSchema>;
export const configurePresentationSchema = z.object({
  id: z.guid(),
  nombre: z.string().trim().min(1).max(100),
  referenciaCodigo: z.enum(
    PRODUCT_UNITS.map((unit) => unit.codigo) as [
      ProductUnitCode,
      ...ProductUnitCode[],
    ],
  ),
  equivalencia: decimalSchema.refine(
    (value) => Number(value) > 0,
    "La equivalencia debe ser positiva.",
  ),
  precio: z.number().finite().min(0).max(1e9),
  esCompra: z.boolean(),
  esVenta: z.boolean(),
  activa: z.boolean(),
  soloEnteros: z.boolean(),
  version: z.number().int().nonnegative(),
  codigoBarras: z.string().trim().max(80).nullable().optional(),
});
export type ConfigurePresentation = z.infer<typeof configurePresentationSchema>;
export function presentationConfigFromStored(
  raw: Record<string, unknown>,
  baseCode: string,
  basePrice: number,
): ConfigurePresentation | null {
  const factor = raw.factor_exacto ?? raw.factor;
  const parsed = configurePresentationSchema.safeParse({
    id: raw.id,
    nombre: raw.nombre,
    referenciaCodigo: raw.referencia_codigo ?? baseCode,
    equivalencia: String(raw.equivalencia ?? factor),
    precio: Number(raw.precio_venta ?? basePrice * Number(factor)),
    esCompra: raw.es_compra,
    esVenta: raw.es_venta,
    activa: raw.activa ?? true,
    soloEnteros: raw.solo_enteros ?? false,
    version: raw.version ?? 1,
    codigoBarras: raw.codigo_barras ?? null,
  });
  return parsed.success ? parsed.data : null;
}
export const productUnitSnapshotSchema = z.object({
  presentacionId: z.guid(),
  version: z.number().int().nonnegative(),
  nombre: z.string().min(1).max(100),
  unidadBaseId: z.guid(),
  factor: decimalSchema,
  cantidad: decimalSchema,
  cantidadBase: decimalSchema,
  precioUnitario: z.number().finite().min(0),
  soloEnteros: z.boolean().default(false),
});
export type ProductUnitSnapshot = z.infer<typeof productUnitSnapshotSchema>;
export function productUnitSnapshot(
  presentation: ProductPresentation,
  baseId: string,
  quantity: number,
  price = presentation.precio,
): ProductUnitSnapshot {
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1e12)
    throw Error("Cantidad no válida.");
  if (presentation.soloEnteros && !Number.isInteger(quantity))
    throw Error(
      "Selecciona la unidad de peso o volumen para vender fracciones de este empaque.",
    );
  const cantidad = quantity.toFixed(12).replace(/\.?0+$/, "");
  return productUnitSnapshotSchema.parse({
    presentacionId: presentation.id,
    version: presentation.version,
    nombre: presentation.nombre,
    unidadBaseId: baseId,
    factor: presentation.factor,
    cantidad,
    cantidadBase: presentationQuantity(cantidad, presentation.factor),
    precioUnitario: price,
    soloEnteros: presentation.soloEnteros,
  });
}
export function inventoryQuantity(line: {
  cantidad: number;
  unidadSnapshot?: ProductUnitSnapshot;
}): number {
  return line.unidadSnapshot
    ? Number(line.unidadSnapshot.cantidadBase)
    : line.cantidad;
}
/** Catalog choices share a product UUID and stock; a presentation is never a second SKU. */
export function productUnitChoices<
  T extends {
    id: string;
    nombre: string;
    precio: number;
    codigoBarras: string;
    unidadNombre?: string;
  },
>(
  product: T,
  rows: Record<string, unknown>[],
  mode: "venta" | "compra" = "venta",
): Array<T & { presentacionId?: string; presentacionVersion?: number }> {
  return [
    {
      ...product,
      nombre:
        product.nombre +
        (product.unidadNombre ? ` · ${product.unidadNombre}` : ""),
    },
    ...rows
      .filter(
        (row) =>
          row.activa &&
          !row.eliminado_en &&
          row[mode === "venta" ? "es_venta" : "es_compra"] &&
          row.precio_venta !== null &&
          row.precio_venta !== undefined,
      )
      .map((row) => ({
        ...product,
        nombre: `${product.nombre} · ${String(row.nombre)}`,
        precio: Number(row.precio_venta),
        codigoBarras: String(row.codigo_barras ?? ""),
        presentacionId: String(row.id),
        presentacionVersion: Number(row.version),
      })),
  ];
}
