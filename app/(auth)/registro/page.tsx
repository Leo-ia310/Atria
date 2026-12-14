"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { Check } from "lucide-react";
import { registrarEmpresa } from "@/lib/actions/registro";
import {
  CICLOS_FACTURACION,
  DESCUENTO_TRIMESTRAL_PORCENTAJE,
  type CicloFacturacion,
  DESCUENTO_ANUAL_PORCENTAJE,
  DESCUENTO_SEMESTRAL_PORCENTAJE,
  DIAS_TRIAL_PLAN_PAGO,
  PLANES_ARRAY,
  descripcionTotalAnualPlan,
  precioMensualizadoPlan,
} from "@/lib/pricing";
import { PAISES_ARRAY, PAIS_DEFAULT, type PaisCodigo, getPaisConfig } from "@/lib/paises";
import {
  registroAdminSchema,
  registroEmpresaSchema,
  registroPlanSchema,
} from "@/lib/validations/auth";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { cn, formatearMoneda } from "@/lib/utils";

type Paso = 1 | 2 | 3;

function validarPassword(pw: string): string | null {
  if (pw.length < 8) return "Mínimo 8 caracteres";
  if (!/[A-Z]/.test(pw)) return "Debe incluir una mayúscula";
  if (!/[0-9]/.test(pw)) return "Debe incluir un número";
  return null;
}

type EstadoEmpresa = {
  razonSocial: string;
  nombreComercial: string;
  identificacionFiscal: string;
  tipoEmpresa: "general" | "restaurante" | "retail" | "servicios";
  pais: PaisCodigo;
  moneda: string;
};

type EstadoAdmin = {
  nombre: string;
  email: string;
  password: string;
  confirmarPassword: string;
};

type EstadoPlan = {
  planId: "demo" | "pro" | "enterprise";
  ciclo: CicloFacturacion;
};

type RegistroViewProps = {
  paso: Paso;
  setPaso: Dispatch<SetStateAction<Paso>>;
  empresa: EstadoEmpresa;
  setEmpresa: Dispatch<SetStateAction<EstadoEmpresa>>;
  paisConfig: ReturnType<typeof getPaisConfig>;
  actualizarPais: (pais: PaisCodigo) => void;
  admin: EstadoAdmin;
  setAdmin: Dispatch<SetStateAction<EstadoAdmin>>;
  plan: EstadoPlan;
  setPlan: Dispatch<SetStateAction<EstadoPlan>>;
  aceptaTerminos: boolean;
  setAceptaTerminos: Dispatch<SetStateAction<boolean>>;
  errorGlobal: string | null;
  exitoGlobal: string | null;
  errores: ErroresRegistro;
  continuar: (pasoActual: Paso) => void;
  enviando: boolean;
  enviar: () => Promise<void>;
};

type ErroresEmpresa = Partial<Record<keyof EstadoEmpresa, string>>;
type ErroresAdmin = Partial<Record<keyof EstadoAdmin, string>>;
type ErroresPlan = Partial<Record<keyof EstadoPlan | "aceptaTerminos", string>>;
type ErroresRegistro = {
  empresa: ErroresEmpresa;
  admin: ErroresAdmin;
  plan: ErroresPlan;
};

const PASOS = [
  { num: 1, label: "Empresa" },
  { num: 2, label: "Administrador" },
  { num: 3, label: "Plan" },
];

function erroresDesdeIssues<T extends string>(
  issues: { path: PropertyKey[]; message: string }[],
): Partial<Record<T, string>> {
  const resultado: Partial<Record<T, string>> = {};
  for (const issue of issues) {
    const campo = issue.path[0];
    if (typeof campo === "string" && !resultado[campo as T]) {
      resultado[campo as T] = issue.message;
    }
  }
  return resultado;
}

export default function RegistroPage() {
  const router = useRouter();
  const [paso, setPaso] = useState<Paso>(1);
  const [errorGlobal, setErrorGlobal] = useState<string | null>(null);
  const [exitoGlobal, setExitoGlobal] = useState<string | null>(null);
  const [errores, setErrores] = useState<ErroresRegistro>({
    empresa: {},
    admin: {},
    plan: {},
  });
  const [enviando, setEnviando] = useState(false);

  const paisDefault = getPaisConfig(PAIS_DEFAULT);
  const [empresa, setEmpresa] = useState<EstadoEmpresa>({
    razonSocial: "",
    nombreComercial: "",
    identificacionFiscal: "",
    tipoEmpresa: "general",
    pais: PAIS_DEFAULT,
    moneda: paisDefault.moneda,
  });
  const [admin, setAdmin] = useState<EstadoAdmin>({
    nombre: "",
    email: "",
    password: "",
    confirmarPassword: "",
  });
  const [plan, setPlan] = useState<EstadoPlan>({ planId: "demo", ciclo: "mensual" });
  const [aceptaTerminos, setAceptaTerminos] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const planParam = params.get("plan");
    const cicloParam = params.get("ciclo");
    setPlan((actual) => ({
      planId:
        planParam === "pro" || planParam === "enterprise" || planParam === "demo"
          ? planParam
          : actual.planId,
      ciclo:
        cicloParam === "anual" ||
        cicloParam === "trimestral" ||
        cicloParam === "semestral" ||
        cicloParam === "mensual"
          ? cicloParam
          : actual.ciclo,
    }));
  }, []);

  function actualizarPais(codigo: PaisCodigo) {
    const cfg = getPaisConfig(codigo);
    setEmpresa((e) => ({ ...e, pais: codigo, moneda: cfg.moneda }));
  }

  const paisConfig = getPaisConfig(empresa.pais);

  function validarEmpresa() {
    const parsed = registroEmpresaSchema.safeParse(empresa);
    const nuevos = parsed.success
      ? {}
      : erroresDesdeIssues<keyof EstadoEmpresa>(parsed.error.issues);
    setErrores((actual) => ({ ...actual, empresa: nuevos }));
    return parsed.success;
  }

  function validarAdmin() {
    const parsed = registroAdminSchema.safeParse(admin);
    const nuevos = parsed.success ? {} : erroresDesdeIssues<keyof EstadoAdmin>(parsed.error.issues);
    setErrores((actual) => ({ ...actual, admin: nuevos }));
    return parsed.success;
  }

  function validarPlan() {
    const parsed = registroPlanSchema.safeParse(plan);
    const nuevos: ErroresPlan = parsed.success
      ? {}
      : erroresDesdeIssues<keyof EstadoPlan>(parsed.error.issues);
    if (!aceptaTerminos) {
      nuevos.aceptaTerminos =
        "Debes aceptar los Términos y Condiciones y la Política de Privacidad.";
    }
    setErrores((actual) => ({ ...actual, plan: nuevos }));
    return parsed.success && aceptaTerminos;
  }

  function continuar(pasoActual: Paso) {
    setErrorGlobal(null);
    setExitoGlobal(null);
    if (pasoActual === 1 && validarEmpresa()) setPaso(2);
    if (pasoActual === 2 && validarAdmin()) setPaso(3);
  }

  async function enviar() {
    setErrorGlobal(null);
    setExitoGlobal(null);
    const empresaOk = validarEmpresa();
    const adminOk = validarAdmin();
    const planOk = validarPlan();
    if (!empresaOk) {
      setPaso(1);
      return;
    }
    if (!adminOk) {
      setPaso(2);
      return;
    }
    if (!planOk) {
      setPaso(3);
      return;
    }
    setEnviando(true);
    try {
      const res = await registrarEmpresa({ empresa, admin, plan, aceptaTerminos });
      if (!res.ok) {
        setErrorGlobal(res.error);
        setEnviando(false);
        return;
      }
      setExitoGlobal("Cuenta creada correctamente. Iniciando sesión...");
      const login = await signIn("credentials", {
        email: admin.email,
        password: admin.password,
        redirect: false,
      });
      setEnviando(false);
      if (login?.error) {
        setErrorGlobal("Cuenta creada, pero no pudimos iniciar sesión. Intenta desde /login.");
        return;
      }
      irADashboard();
    } catch (error) {
      console.error("[registro] Error inesperado al crear cuenta.", error);
      setErrorGlobal("No pudimos crear tu cuenta en este momento. Intenta de nuevo.");
      setExitoGlobal(null);
      setEnviando(false);
    }
  }

  function irADashboard() {
    router.push("/dashboard?bienvenida=1");
    router.refresh();
  }

  return registroView({
    paso,
    setPaso,
    empresa,
    setEmpresa,
    paisConfig,
    actualizarPais,
    admin,
    setAdmin,
    plan,
    setPlan,
    aceptaTerminos,
    setAceptaTerminos,
    errorGlobal,
    exitoGlobal,
    errores,
    continuar,
    enviando,
    enviar,
  });
}

function registroView({
  paso,
  setPaso,
  empresa,
  setEmpresa,
  paisConfig,
  actualizarPais,
  admin,
  setAdmin,
  plan,
  setPlan,
  aceptaTerminos,
  setAceptaTerminos,
  errorGlobal,
  exitoGlobal,
  errores,
  continuar,
  enviando,
  enviar,
}: RegistroViewProps) {
  return (
    <div className="w-full max-w-[540px]">
      <div className="arca-card p-8">
        <ol className="mb-7 flex items-center gap-3">
          {PASOS.map((p, i) => {
            const completo = paso > p.num;
            const activo = paso === p.num;
            return (
              <li key={p.num} className="flex flex-1 items-center gap-2">
                <div
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full border text-[12px] font-semibold",
                    completo &&
                      "border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-white",
                    activo &&
                      !completo &&
                      "border-[color:var(--color-primary)] text-[color:var(--color-primary)]",
                    !activo &&
                      !completo &&
                      "border-[color:var(--color-border-strong)] text-[color:var(--color-text-muted)]",
                  )}
                >
                  {completo ? <Check size={14} /> : p.num}
                </div>
                <span
                  className={cn(
                    "text-[12px] font-medium uppercase tracking-wide",
                    activo
                      ? "text-[color:var(--color-text-primary)]"
                      : "text-[color:var(--color-text-muted)]",
                  )}
                >
                  {p.label}
                </span>
                {i < PASOS.length - 1 && (
                  <div className="ml-1 h-px flex-1 bg-[color:var(--color-border)]" />
                )}
              </li>
            );
          })}
        </ol>

        {paso === 1 && (
          <div>
            <h1 className="text-xl text-[color:var(--color-text-primary)]">
              Cuéntanos de tu negocio
            </h1>
            <p className="mt-1 text-small text-[color:var(--color-text-muted)]">
              Esto define tu moneda, impuestos y formato de facturación.
            </p>
            <div className="mt-6 space-y-4">
              <Input
                label="Razón social"
                placeholder="Ferretería La Esperanza S.A."
                value={empresa.razonSocial}
                error={errores.empresa.razonSocial}
                onChange={(e) => setEmpresa((p) => ({ ...p, razonSocial: e.target.value }))}
              />
              <Input
                label="Nombre comercial (opcional)"
                placeholder="La Esperanza"
                value={empresa.nombreComercial}
                error={errores.empresa.nombreComercial}
                onChange={(e) => setEmpresa((p) => ({ ...p, nombreComercial: e.target.value }))}
              />
              <Select
                label="Tipo de empresa"
                value={empresa.tipoEmpresa}
                error={errores.empresa.tipoEmpresa}
                onChange={(e) =>
                  setEmpresa((p) => ({
                    ...p,
                    tipoEmpresa: e.target.value as EstadoEmpresa["tipoEmpresa"],
                  }))
                }
                options={[
                  { value: "general", label: "Comercio general" },
                  { value: "restaurante", label: "Restaurante / cafeteria" },
                  { value: "retail", label: "Tienda / retail" },
                  { value: "servicios", label: "Servicios profesionales" },
                ]}
                hint="Si eliges restaurante, ARCA activara menu virtual y pedidos de cocina."
              />
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="País"
                  value={empresa.pais}
                  error={errores.empresa.pais}
                  onChange={(e) => actualizarPais(e.target.value as PaisCodigo)}
                  options={PAISES_ARRAY.map((p) => ({
                    value: p.codigo,
                    label: p.nombre,
                  }))}
                />
                <Input
                  label="Moneda"
                  value={empresa.moneda}
                  error={errores.empresa.moneda}
                  disabled
                  hint={`Auto según ${paisConfig.nombre}`}
                />
              </div>
              <Input
                label={`Identificación fiscal (${paisConfig.idFiscalNombre}, opcional)`}
                placeholder="Puedes completarlo despues"
                value={empresa.identificacionFiscal}
                error={errores.empresa.identificacionFiscal}
                onChange={(e) =>
                  setEmpresa((p) => ({ ...p, identificacionFiscal: e.target.value }))
                }
                hint={`Puedes agregarlo despues. El impuesto principal sera ${paisConfig.impuestoNombre} ${(paisConfig.tasaDefault * 100).toFixed(0)}%`}
              />
            </div>
            <div className="mt-7 flex justify-end">
              <Button onClick={() => continuar(1)}>Continuar</Button>
            </div>
          </div>
        )}

        {paso === 2 && (
          <div>
            <h1 className="text-xl text-[color:var(--color-text-primary)]">
              Crea tu cuenta de administrador
            </h1>
            <p className="mt-1 text-small text-[color:var(--color-text-muted)]">
              Tendrás acceso total al sistema. Después puedes invitar más usuarios.
            </p>
            <div className="mt-6 space-y-4">
              <Input
                label="Tu nombre"
                placeholder="Juan Pérez"
                autoComplete="name"
                value={admin.nombre}
                error={errores.admin.nombre}
                onChange={(e) => setAdmin((p) => ({ ...p, nombre: e.target.value }))}
              />
              <Input
                label="Correo electrónico"
                type="email"
                autoComplete="email"
                placeholder="juan@empresa.com"
                value={admin.email}
                error={errores.admin.email}
                onChange={(e) => setAdmin((p) => ({ ...p, email: e.target.value }))}
              />
              <Input
                label="Contraseña"
                type="password"
                autoComplete="new-password"
                placeholder="Mínimo 8 caracteres, una mayúscula y un número"
                value={admin.password}
                onChange={(e) => setAdmin((p) => ({ ...p, password: e.target.value }))}
                error={
                  errores.admin.password ||
                  (admin.password.length > 0
                    ? (validarPassword(admin.password) ?? undefined)
                    : undefined)
                }
                hint={
                  admin.password.length === 0
                    ? "Mínimo 8 caracteres, una mayúscula y un número"
                    : undefined
                }
              />
              <Input
                label="Confirmar contraseña"
                type="password"
                autoComplete="new-password"
                value={admin.confirmarPassword}
                onChange={(e) => setAdmin((p) => ({ ...p, confirmarPassword: e.target.value }))}
                error={
                  errores.admin.confirmarPassword ||
                  (admin.confirmarPassword && admin.password !== admin.confirmarPassword
                    ? "Las contraseñas no coinciden"
                    : undefined)
                }
              />
            </div>
            <div className="mt-7 flex justify-between">
              <Button variant="ghost" onClick={() => setPaso(1)}>
                ← Atrás
              </Button>
              <Button onClick={() => continuar(2)}>Continuar</Button>
            </div>
          </div>
        )}

        {paso === 3 && (
          <div>
            <h1 className="text-xl text-[color:var(--color-text-primary)]">Elige tu plan</h1>
            <p className="mt-1 text-small text-[color:var(--color-text-muted)]">
              Demo es limitado; Pro y Enterprise empiezan con prueba gratis de 15 dias.
            </p>

            <div className="mt-5 inline-flex flex-wrap rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-2)] p-0.5 text-small">
              {CICLOS_FACTURACION.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setPlan((p) => ({ ...p, ciclo: c }))}
                  className={cn(
                    "rounded px-3 py-1 transition",
                    plan.ciclo === c
                      ? "bg-[color:var(--color-primary)] font-medium text-white shadow-sm"
                      : "text-[color:var(--color-text-muted)]",
                  )}
                >
                  {c === "mensual"
                    ? "Mensual"
                    : c === "trimestral"
                      ? `Trimestral (-${DESCUENTO_TRIMESTRAL_PORCENTAJE}%)`
                      : c === "semestral"
                        ? `Semestral (-${DESCUENTO_SEMESTRAL_PORCENTAJE}%)`
                        : `Anual (-${DESCUENTO_ANUAL_PORCENTAJE}%)`}
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-3">
              {PLANES_ARRAY.map((p) => {
                const seleccionado = plan.planId === p.id;
                const precio = precioMensualizadoPlan(p, plan.ciclo);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlan((s) => ({ ...s, planId: p.id }))}
                    className={cn(
                      "w-full rounded-md border p-4 text-left transition",
                      seleccionado
                        ? "border-[color:var(--color-primary)] bg-[color:var(--color-surface-2)] ring-2 ring-[color:var(--color-tertiary)]/40"
                        : "border-[color:var(--color-border)] bg-[color:var(--color-surface-2)] hover:border-[color:var(--color-border-strong)]",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-base font-semibold text-[color:var(--color-text-primary)]">
                            {p.nombre}
                          </span>
                          {p.id !== "demo" && (
                            <span className="arca-badge arca-badge-success">
                              {DIAS_TRIAL_PLAN_PAGO} dias gratis
                            </span>
                          )}
                          {p.destacado && (
                            <span className="arca-badge arca-badge-info">Popular</span>
                          )}
                        </div>
                        <p className="mt-0.5 text-small text-[color:var(--color-text-muted)]">
                          {p.descripcionCorta}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-base font-semibold text-[color:var(--color-text-primary)]">
                          {precio === 0
                            ? "Gratis"
                            : formatearMoneda(precio, "NI").replace("C$", "$")}
                        </div>
                        {precio > 0 && (
                          <div className="text-[11px] text-[color:var(--color-text-muted)]">
                            /mes
                          </div>
                        )}
                        <div className="mt-1 text-[11px] font-medium text-[color:var(--color-text-secondary)]">
                          {descripcionTotalAnualPlan(p, plan.ciclo)}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <label className="mt-6 flex cursor-pointer items-start gap-2.5 text-small text-[color:var(--color-text-secondary)]">
              <input
                type="checkbox"
                checked={aceptaTerminos}
                onChange={(e) => setAceptaTerminos(e.target.checked)}
                className="mt-0.5 h-4 w-4 flex-shrink-0 accent-[color:var(--color-primary)]"
              />
              <span>
                He leído y acepto los{" "}
                <Link
                  href="/legal/terminos"
                  target="_blank"
                  className="font-medium text-[color:var(--color-primary)] hover:underline"
                >
                  Términos y Condiciones
                </Link>{" "}
                y la{" "}
                <Link
                  href="/legal/privacidad"
                  target="_blank"
                  className="font-medium text-[color:var(--color-primary)] hover:underline"
                >
                  Política de Privacidad
                </Link>
                .
              </span>
            </label>

            {errorGlobal && (
              <div className="mt-4 rounded-md bg-[color:var(--color-error-bg)] px-3 py-2 text-small text-[color:var(--color-error)]">
                {errorGlobal}
              </div>
            )}

            {errores.plan.aceptaTerminos && (
              <div className="mt-4 rounded-md bg-[color:var(--color-error-bg)] px-3 py-2 text-small text-[color:var(--color-error)]">
                {errores.plan.aceptaTerminos}
              </div>
            )}

            {exitoGlobal && (
              <div className="mt-4 rounded-md bg-[color:var(--color-success-bg)] px-3 py-2 text-small text-[color:var(--color-success)]">
                {exitoGlobal}
              </div>
            )}

            <div className="mt-7 flex justify-between">
              <Button variant="ghost" onClick={() => setPaso(2)} disabled={enviando}>
                ← Atrás
              </Button>
              <Button onClick={enviar} loading={enviando}>
                {plan.planId === "demo" ? "Crear cuenta" : "Empezar prueba gratis"}
              </Button>
            </div>
          </div>
        )}
      </div>

      <p className="mt-6 text-center text-small text-[color:var(--color-text-muted)]">
        ¿Ya tienes cuenta?{" "}
        <Link
          href="/login"
          className="font-medium text-[color:var(--color-primary)] hover:underline"
        >
          Inicia sesión
        </Link>
      </p>
    </div>
  );
}
