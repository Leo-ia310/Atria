# Períodos mensuales y automatización

Configuración → Períodos contables muestra primero el mes actual y el listado de meses existentes, con estado, fechas, asientos y acciones manuales. Se puede crear un mes anterior seleccionando mes y año, cerrar o reabrir un mes existente y consultar el listado sin permiso de modificación desde Contabilidad. La automatización y los avisos quedan en un bloque plegado separado.

Web y Desktop reutilizan `components/periodos/PeriodManager.tsx` y el mismo calendario por zona horaria. Las modificaciones Desktop siguen siendo online, mediante los comandos y permisos existentes. El listado de Desktop usa la réplica contable existente; no se modifica SQLite ni su cola.

Guardar apertura automática crea el mes actual si falta, dentro de la transacción existente. El cron sigue preparando los siguientes meses; si aún no ha corrido, la primera operación puede crear únicamente el período actual y solo cuando la empresa tenga activada esa política. Nunca se reabren automáticamente meses cerrados ni se crean meses antiguos para eludir un cierre. Un mes anterior requiere intervención explícita desde el listado.

Crear, cerrar y reabrir registra auditoría del usuario y de los estados anterior/posterior. Se reutiliza el bloqueo de empresa de `executeBusinessAction`, la unicidad de empresa/año/mes y la validación multiempresa. No hay migraciones ni reparación de documentos históricos. Cerrar un mes puede impedir sincronizar operaciones de ese mes que sigan en equipos desconectados; el formulario pide revisar sus colas antes del cierre manual.

## Verificaciones

- `test-desktop-sync.mjs --periods-only`: apertura inmediata, guardado concurrente sin duplicados, cierre/reapertura de meses anteriores, auditoría, permisos, empresa, reapertura automática prohibida, recuperación del mes actual si falta el cron y conservación de meses históricos.
- `test-desktop-sync.mjs --mobile-only`: ventas offline, rechazo por cierre sin efectos parciales, reapertura y repetición de la misma operación sin duplicados; caja original, cobros/pagos y conciliación de dos dispositivos.
- 25 pruebas de POS/calendario, incluida la diferencia de mes entre UTC y Nicaragua al cambiar de año.
- Interfaz compartida ejecutada en Electron: listado antes de automatización, reapertura actual, cierre y reapertura históricos, creación de mes seleccionado y consulta sin botones de edición cuando falta permiso.
- TypeScript en ambos repositorios y build de Desktop. Los registros locales correspondientes llevan el prefijo `period-`.

Estas pruebas usan datos ficticios y PostgreSQL temporal. No se generó ni publicó un instalador por esta corrección; cambiar el código Desktop en main no actualiza un ejecutable que ya esté instalado.
