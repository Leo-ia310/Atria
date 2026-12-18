import {MonthlyPeriods} from "@/components/periodos/MonthlyPeriods";
import {validarAccion} from "@/lib/server-access";
import { and, count, desc, eq, inArray, type SQL } from "drizzle-orm";
import { dbConEmpresa } from "@/lib/db";
import { asientosContables, periodosContables } from "@/lib/db/schema";
import { requireSession } from "@/lib/actions/session-helpers";
import { getEmpresaMetadata } from "@/lib/tenant-data";
import { PageHeader } from "@/components/layout/PageHeader";
import { getSucursalScope, selectedSucursalIds } from "@/lib/sucursal-scope";
import { BotonExportarExcel } from "@/components/ui/BotonExportarExcel";

export default async function PeriodosPage() {
  const user = await requireSession();
  const read=await validarAccion(user,{modulo:"contabilidad"});
  if(!read.ok)return <p role="alert">{read.error}</p>;

  const [empresa, scope] = await Promise.all([
    getEmpresaMetadata(user.empresaId),
    getSucursalScope(user),
  ]);
  const sucursalIds = selectedSucursalIds(scope);
  const filtrosAsientos: SQL[] = [
    eq(asientosContables.periodoId, periodosContables.id),
    eq(asientosContables.empresaId, user.empresaId),
    eq(asientosContables.estado, "registrado"),
  ];
  if (sucursalIds) {
    filtrosAsientos.push(inArray(asientosContables.sucursalId, sucursalIds));
  }

  const periodos = await dbConEmpresa(user.empresaId,tx=>tx
    .select({
      id: periodosContables.id,
      anio: periodosContables.anio,
      mes: periodosContables.mes,
      fechaInicio: periodosContables.fechaInicio,
      fechaFin: periodosContables.fechaFin,
      estado: periodosContables.estado,
      cerradoEn: periodosContables.cerradoEn,
      numAsientos: count(asientosContables.id),
    })
    .from(periodosContables)
    .leftJoin(asientosContables, and(...filtrosAsientos))
    .where(eq(periodosContables.empresaId, user.empresaId))
    .groupBy(
      periodosContables.id,
      periodosContables.anio,
      periodosContables.mes,
      periodosContables.fechaInicio,
      periodosContables.fechaFin,
      periodosContables.estado,
      periodosContables.cerradoEn,
    )
    .orderBy(desc(periodosContables.anio), desc(periodosContables.mes)));

  const access=await validarAccion(user,{modulo:"contabilidad",permisos:"contabilidad.cerrar_periodo"});
  return <div className="space-y-5">
    <PageHeader title="Períodos contables" subtitle={`${periodos.length} períodos · ${periodos.filter(p=>p.estado==='abierto').length} abiertos${scope.visible?` · ${scope.etiqueta}`:''}`} actions={<BotonExportarExcel recurso="periodos"/>}/>
    <MonthlyPeriods periods={periodos.map(p=>({...p,asientos:p.numAsientos}))} zone={empresa?.zonaHoraria??'America/Managua'} canManage={access.ok}/>
  </div>;
}
