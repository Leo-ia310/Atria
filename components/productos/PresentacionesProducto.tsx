"use client";
import {
  PRODUCT_UNITS,
  configurePresentationSchema,
  productPresentationFactor,
  presentationQuantity,
  type ConfigurePresentation,
} from "../../lib/product-units";
import type { ReactNode } from "react";
type ChangeValue = (event: { target: { value: string } }) => void;
type InputControl = (props: {
  id?: string;
  label: string;
  value: string | number;
  onChange: ChangeValue;
  placeholder?: string;
  type?: string;
  min?: string;
  step?: string;
  inputMode?: "decimal";
}) => ReactNode;
type SelectControl = (props: {
  id?: string;
  label: string;
  value: string;
  onChange: ChangeValue;
  options: Array<{ value: string; label: string }>;
}) => ReactNode;
type ButtonControl = (props: {
  type: "button";
  variant: "secondary";
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) => ReactNode;

export function PresentacionesProducto({
  baseCodigo,
  precioBase,
  values,
  onChange,
  controls,
}: {
  baseCodigo?: string;
  precioBase: number;
  values: ConfigurePresentation[] | undefined;
  onChange: (values: ConfigurePresentation[]) => void;
  controls: {
    Input: InputControl;
    Select: SelectControl;
    Button: ButtonControl;
  };
}) {
  const { Input, Select, Button } = controls;
  const base = PRODUCT_UNITS.find((unit) => unit.codigo === baseCodigo);
  const rows = values ?? [];
  const patch = (id: string, changes: Partial<ConfigurePresentation>) =>
    onChange(rows.map((row) => (row.id === id ? { ...row, ...changes } : row)));
  return (
    <section className="space-y-4 rounded-xl border border-[color:var(--color-border)] p-4">
      <div>
        <h3 className="font-semibold">Presentaciones de compra y venta</h3>
        <p className="text-sm text-[color:var(--color-text-muted)]">
          Todas descuentan de la misma existencia. Define el peso o volumen real
          del empaque.
        </p>
      </div>
      {!base ? (
        <p className="text-sm">
          Selecciona una unidad de inventario reconocida para configurar
          conversiones. Las unidades anteriores se conservan.
        </p>
      ) : (
        <>
          <p className="text-sm">
            Inventario y mínimos en {base.nombre.toLowerCase()}. El quintal
            sugerido es de 100 lb y el galón es estadounidense.
          </p>
          {rows.map((row) => {
            let equivalent = "",
              suggested: number | undefined;
            try {
              const factor = productPresentationFactor(
                row.equivalencia,
                row.referenciaCodigo,
                base.codigo,
              );
              equivalent = presentationQuantity("1", factor);
              suggested = Math.round(Number(factor) * precioBase * 100) / 100;
            } catch {
              /* Incomplete drafts stay editable. */
            }
            return (
              <div
                key={row.id}
                className="space-y-3 rounded-lg border border-[color:var(--color-border)] p-3"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    id={`presentation-${row.id}-name`}
                    label="Nombre de presentación"
                    value={row.nombre}
                    placeholder="Saco de 50 kg"
                    onChange={(e) => patch(row.id, { nombre: e.target.value })}
                  />
                  <Input
                    id={`presentation-${row.id}-content`}
                    label="Contenido por presentación"
                    inputMode="decimal"
                    value={row.equivalencia}
                    placeholder="50"
                    onChange={(e) =>
                      patch(row.id, { equivalencia: e.target.value })
                    }
                  />
                  <Select
                    id={`presentation-${row.id}-unit`}
                    label="Unidad del contenido"
                    value={row.referenciaCodigo}
                    options={PRODUCT_UNITS.filter(
                      (unit) => unit.dimension === base.dimension,
                    ).map((unit) => ({
                      value: unit.codigo,
                      label: unit.nombre,
                    }))}
                    onChange={(e) =>
                      patch(row.id, {
                        referenciaCodigo: e.target
                          .value as ConfigurePresentation["referenciaCodigo"],
                      })
                    }
                  />
                  <Input
                    id={`presentation-${row.id}-price`}
                    label="Precio por presentación"
                    type="number"
                    min="0"
                    step="0.0001"
                    value={row.precio}
                    onChange={(e) =>
                      patch(row.id, { precio: Number(e.target.value) })
                    }
                  />
                  <Input
                    id={`presentation-${row.id}-barcode`}
                    label="Código de barras opcional"
                    value={row.codigoBarras ?? ""}
                    onChange={(e) =>
                      patch(row.id, { codigoBarras: e.target.value })
                    }
                  />
                </div>
                {!configurePresentationSchema.safeParse(row).success && (
                  <p
                    role="alert"
                    className="text-sm text-[color:var(--color-error)]"
                  >
                    Completa el nombre, un contenido positivo y un precio válido
                    para guardar esta presentación.
                  </p>
                )}
                {equivalent && (
                  <p className="text-sm">
                    1 {row.nombre || "presentación"} = {equivalent}{" "}
                    {base.nombre.toLowerCase()}.
                  </p>
                )}
                {suggested !== undefined && Number.isFinite(suggested) && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => patch(row.id, { precio: suggested! })}
                  >
                    Usar precio proporcional {suggested.toFixed(2)}
                  </Button>
                )}
                <div className="flex flex-wrap gap-4 text-sm">
                  {(
                    [
                      ["esCompra", "Compra"],
                      ["esVenta", "Venta"],
                      ["soloEnteros", "Solo empaques completos"],
                      ["activa", "Activa"],
                    ] as const
                  ).map(([field, label]) => (
                    <label key={field} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={row[field]}
                        onChange={(e) =>
                          patch(row.id, { [field]: e.target.checked })
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    row.version === 0
                      ? onChange(rows.filter((item) => item.id !== row.id))
                      : patch(row.id, { activa: false })
                  }
                >
                  {row.version === 0
                    ? "Quitar borrador"
                    : "Desactivar presentación"}
                </Button>
              </div>
            );
          })}
          <Button
            type="button"
            variant="secondary"
            disabled={rows.length >= 50}
            onClick={() =>
              onChange([
                ...rows,
                {
                  id: crypto.randomUUID(),
                  nombre: "",
                  referenciaCodigo: base.codigo,
                  equivalencia: "",
                  precio: 0,
                  version: 0,
                  activa: true,
                  esCompra: true,
                  esVenta: true,
                  soloEnteros: true,
                  codigoBarras: null,
                },
              ])
            }
          >
            Agregar presentación
          </Button>
        </>
      )}
    </section>
  );
}
