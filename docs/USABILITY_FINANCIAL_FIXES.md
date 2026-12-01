# Correcciones de uso e integridad comercial

Alcance local: Web y ARCA Desktop. No se modifican históricos, colas, UUID ni claves. No hay migración SQL ni SQLite; la automatización utiliza la tabla `configuraciones` existente. No se publican instaladores ni se ejecuta el cron en producción.

- Inventario: rangos agrupados por precio y existencias, límites Desde/Hasta, accesos Precio cero/Sin existencias y limpieza dentro del panel. La búsqueda, modo de código y rangos se conservan durante la sesión, separados por empresa, usuario y sucursales. Listado y detalle reutilizan `inventoryStockQuery`: misma empresa, sucursales y almacenes activos. El detalle muestra la unidad real.
- Cotizaciones/proformas: listado con borde de tarjeta; detalle en ruta propia mediante Ver detalle, tabla de productos, condiciones separadas y botones espaciados. Guardar no abre el detalle. Se conserva la sucursal seleccionada y se restablece la búsqueda al guardar. Los borradores locales siguen disponibles 24 horas. La generación de documentos sigue usando los servicios, snapshots y auditoría existentes.
- Clientes/compras/proveedores: búsqueda Web con espera de 350 ms sin Enter; filtros adyacentes y limpieza dentro del panel. Desktop mantiene búsqueda inmediata y agrupa sus filtros junto al buscador.
- Se retiran de las pantallas la extensión de anticipos/recibos/estados de cuenta, la extensión de anulación/diseño bajo las facturas, los paneles de movimientos/conciliación de caja y el editor de presentaciones en productos. No se eliminan sus registros ni los servicios que utilizan las operaciones existentes. La ruta avanzada de CxC regresa al listado normal.
- Hora: formato de 12 horas en los formateadores visibles compartidos. Los formatos de fechas para cálculos y almacenamiento se conservan.
- Importes: validación del texto antes de convertirlo a número. Se rechazan más de dos decimales en pagos, cobros y efectivo de caja; precios unitarios, impuestos estimados y cantidades físicas mantienen sus precisiones propias. Las fronteras Web e IPC también validan la precisión de importes. El POS rechaza el caso `189.999999999999999999` y un pago real de 189.99 para una venta de 190.
- Saldos: un centavo pendiente conserva el estado parcial. No se perdona mediante una tolerancia ni se permite pagar un centavo de más. Los residuos históricos con cuatro decimales se conservan; no se reparan automáticamente. El cálculo de saldo restante se comparte entre Web y SQLite.
- Compras nuevas: cantidades enteras y checkbox Aplica impuesto. El texto de cantidad se conserva para evitar que la conversión IEEE-754 oculte fracciones. Las operaciones antiguas ya en cola conservan la compatibilidad de cantidades fraccionarias; la excepción usa exclusivamente la identidad autenticada del adaptador de sincronización y no un campo enviado por el cliente.
- Fechas offline: compras, gastos, abonos y pagos toman el día de negocio de la zona horaria de la empresa, en lugar de cortar el día UTC del timestamp. Las cargas y fechas originales de la cola permanecen intactas.

## Períodos

Configuración Web: `/configuracion/periodos`; Desktop: Configuración → Períodos contables. Permiso existente `contabilidad.cerrar_periodo`, verificado nuevamente en servidor. Apertura/cierre automáticos desactivados por defecto. Avisos y plazos configurables. El cron autenticado `/api/cron/periodos` queda programado diariamente; se activará únicamente al desplegar y configurar expresamente la empresa.

La apertura no reabre un período cerrado. La ejecución usa el mismo bloqueo transaccional por empresa que las operaciones comerciales, la unicidad por empresa/año/mes y auditoría. El cierre respeta la fecha de activación y los días de gracia; comprueba asientos, partidas, turnos y conciliaciones. No incorpora meses históricos a una nueva activación de cierre automático.

**Límite explícito:** con dispositivos Desktop autorizados, el cierre automático se pospone. El protocolo actual no certifica que una cola de un equipo desconectado esté vacía. La interfaz explica que un supervisor debe comprobar las colas y cerrar el período. Apertura y avisos sí funcionan para esos negocios. No se simula una confirmación de sincronización.

Tener abiertos meses diferentes no es, por sí mismo, duplicación. La unicidad del mismo mes ya existe en PostgreSQL y se conserva; permite finalizar el mes anterior mientras se opera en el nuevo.

## Verificación

Pruebas aisladas, sin cargar credenciales de producción:

- `tests/pos/payment-precision.test.ts`, junto con las regresiones POS actuales.
- `scripts/test-desktop-sync.mjs --periods-only`: compras nuevas enteras/sin impuesto; compra fraccionaria antigua y reintento con la misma identidad; inventario listado/detalle, empresa, sucursal y almacenes inactivos; configuración y permisos; apertura concurrente; cierre con gracia; auditoría única; históricos intactos; cierre suspendido por dispositivos.
- CxC/CxP Web autenticadas y SQLite: saldo de un centavo, estado parcial y rechazo de un pago superior al saldo.
- `scripts/test-desktop-sync.mjs --commercial-only`: regresión comercial, documental, CxC y proveedores, concurrencia e idempotencia.
- Renderer Electron real y aislado: búsqueda sin Enter, ubicación/limpieza de filtros, conservación al navegar, borradores 24 h, separación de detalle, PDF, impresión solicitada, decimales y pago insuficiente. El transporte de estas pruebas de interfaz es inyectado; las pruebas SQL anteriores verifican los servicios reales.
- Regresión integrada `--with-desktop`: dos bases SQLite cifradas independientes, reinicios, reintentos, sincronización/convergencia y 1.000 operaciones. Smoke offline completo aprobado.

Las pruebas físicas de impresión y equipos quedan fuera de esta validación. Evidencias de ejecución y capturas están en `Atria-Desktop/output/usability-*`, sin incluirse en Git.
