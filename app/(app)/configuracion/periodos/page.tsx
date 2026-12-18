import {requireSession} from "@/lib/actions/session-helpers";
import {validarAccion} from "@/lib/server-access";
import {getPeriodAutomation} from "@/lib/period-automation";
import {guardarAutomatizacionPeriodos} from "@/lib/actions/periodos";
import {PeriodAutomationForm} from "@/components/configuracion/PeriodAutomationForm";
import PeriodosPage from "../../contabilidad/periodos/page";
export default async function Page(){
  const user=await requireSession(),access=await validarAccion(user,{modulo:"contabilidad",permisos:"contabilidad.cerrar_periodo"});
  if(!access.ok)return <p role="alert">{access.error}</p>;
  return <div className="space-y-6"><PeriodosPage/><details className="arca-card p-5"><summary className="cursor-pointer font-semibold">Automatización y avisos (configuración opcional)</summary><div className="mt-4"><PeriodAutomationForm defaults={await getPeriodAutomation(user.empresaId)} save={guardarAutomatizacionPeriodos}/></div></details></div>;
}
