"use client";
import {parsePaymentInput} from "../../lib/pos-money";

import {CASH_CLOSE_NOTICE} from "../../lib/cash-core";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { cerrarSesion } from "@/lib/actions/caja";
import { formatearMoneda } from "@/lib/utils";
import type { PaisCodigo } from "@/lib/paises";

type ArqueoFormProps = {
  sesionId: string;
  montoEsperado: number;
  pais: PaisCodigo;
};

export function ArqueoForm(props: ArqueoFormProps) {
  return <ArqueoFormInner key={`${props.sesionId}:${props.montoEsperado}`} {...props} />;
}

function ArqueoFormInner({
  sesionId,
  montoEsperado,
  pais,
}: ArqueoFormProps) {
  const router = useRouter();
  const { mostrar } = useToast();
  const [enviando, setEnviando] = useState(false);
  const [montoReal, setMontoReal] = useState(String(montoEsperado));
  const [notas, setNotas] = useState("");

  const montoNum = Number(montoReal)||0;
  const diferencia = montoNum - montoEsperado;
  const tieneError = diferencia < 0;
  const tieneSobrante = diferencia > 0.0001;

  async function enviar() {
    try{parsePaymentInput(montoReal);}catch(error){mostrar("error",(error as Error).message);return;}
    setEnviando(true);
    const res = await cerrarSesion({
      sesionId,
      montoFinalReal: montoNum,
      notas: notas.trim() || undefined,
    });
    setEnviando(false);
    if (!res.ok) {
      mostrar("error", res.error);
      return;
    }
    mostrar("success", "Caja cerrada");
    router.refresh();
  }

  return (
    <>
    <p className="text-small">{CASH_CLOSE_NOTICE}</p>
    <Card>
      <CardHeader title="Arqueo y cierre de caja" />
      <CardBody className="space-y-5">
        <div className="rounded-md bg-[color:var(--color-surface-2)] p-4">
          <div className="flex justify-between text-small">
            <span className="text-[color:var(--color-text-muted)]">Monto esperado</span>
            <span className="font-semibold">{formatearMoneda(montoEsperado, pais)}</span>
          </div>
          <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
            Monto inicial + ventas de contado en esta sesión
          </p>
        </div>

        <div>
          <Input
            label="Monto contado (efectivo real en caja)"
            type="number"
            step="0.01"
            min="0"
            value={montoReal}
            onChange={(e) => setMontoReal(e.target.value)}
          />
          {(tieneError || tieneSobrante) && (
            <p
              className={`mt-1 text-[12px] font-medium ${
                tieneError
                  ? "text-[color:var(--color-error)]"
                  : "text-[color:var(--color-success)]"
              }`}
            >
              {tieneError ? "Faltante" : "Sobrante"}:{" "}
              {formatearMoneda(Math.abs(diferencia), pais)}
            </p>
          )}
          {!tieneError && !tieneSobrante && montoNum > 0 && (
            <p className="mt-1 text-[12px] text-[color:var(--color-success)]">Cuadra exacto ✓</p>
          )}
        </div>

        <Input
          label="Notas (opcional)"
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          placeholder="Observaciones del cierre..."
        />

        <div className="flex justify-end">
          <Button onClick={enviar} loading={enviando} variant="danger">
            Cerrar caja
          </Button>
        </div>
      </CardBody>
    </Card>
    </>
  );
}
