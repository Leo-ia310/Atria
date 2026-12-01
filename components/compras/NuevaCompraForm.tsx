"use client";
import { useRouter } from "next/navigation";
import { useToast } from "../ui/Toast";
import { Card, CardBody, CardHeader } from "../ui/Card";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { useWebAttempt } from "../../lib/use-web-attempt";
import {
  procesarCompra,
  procesarCompraConPresentaciones,
} from "../../lib/actions/compras";
import { PurchaseFormView, type PurchaseFormProps } from "./PurchaseFormView";
const submit = async (input: unknown, key: string) => {
  const items = (input as { items?: Array<{ presentacionId?: string }> }).items;
  return (
    items?.some((item) => item.presentacionId)
      ? procesarCompraConPresentaciones
      : procesarCompra
  )(input, key);
};
export function NuevaCompraForm(
  props: Omit<
    PurchaseFormProps,
    "controls" | "submitPurchase" | "notify" | "onCancel" | "onSaved"
  >,
) {
  const router = useRouter(),
    { mostrar } = useToast(),
    send = useWebAttempt(submit, "compra");
  return (
    <PurchaseFormView
      {...props}
      controls={{ Card, CardBody, CardHeader, Input, Select, Button }}
      submitPurchase={send}
      notify={mostrar}
      onCancel={() => router.back()}
      onSaved={() => {
        router.push("/compras");
        router.refresh();
      }}
    />
  );
}
