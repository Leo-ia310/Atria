import {requireSession} from "@/lib/actions/session-helpers";
import {validarAccion} from "@/lib/server-access";
import {getPeriodAutomation} from "@/lib/period-automation";
import {guardarAutomatizacionPeriodos} from "@/lib/actions/periodos";
import {PeriodAutomationForm} from "@/components/configuracion/PeriodAutomationForm";
import {PageHeader} from "@/components/layout/PageHeader";
export default async function Page(){
  const user=await requireSession(),access=await validarAccion(user,{modulo:"contabilidad",permisos:"contabilidad.cerrar_periodo"});
  if(!access.ok)return <p role="alert">{access.error}</p>;
  return <div className="mx-auto max-w-3xl space-y-5"><PageHeader title="Períodos contables"/><PeriodAutomationForm defaults={await getPeriodAutomation(user.empresaId)} save={guardarAutomatizacionPeriodos}/></div>;
}
