# Unidades y presentaciones · ARCA Web y Desktop

Implementación de unidades y presentaciones para Web y Desktop. Publicar el código no ejecuta migraciones, no genera instaladores y no cambia documentos históricos.

## Uso

1. En **Inventario → Nuevo producto**, seleccionar la **Unidad de inventario**: unidad, gramo, kilogramo, libra, quintal de 100 lb, mililitro, litro o galón estadounidense.
2. Definir las existencias y mínimos en esa unidad. Se mantiene una sola existencia por producto y almacén.
3. En **Presentaciones de compra y venta**, agregar el empaque, su contenido real y su unidad. Ejemplos: `Saco 100 lb`, `Saco 50 kg` y `Galón US`.
4. Indicar precio propio, uso en compra/venta y, opcionalmente, un código de barras exclusivo. El botón de precio proporcional es una sugerencia explícita; no sustituye automáticamente un precio propio.
5. Sincronizar Desktop antes de trabajar offline. La configuración del catálogo se realiza online; las presentaciones descargadas funcionan en las operaciones locales.

Ejemplo: inventario en libras, saco de 100 lb con precio de 800 y precio por libra de 10. Comprar dos sacos ingresa 200 lb; vender cinco libras deja 195 lb. Vender un saco cobra 800 y descuenta 100 lb, sin crear otro SKU.

`Galón US` significa galón líquido estadounidense: **3.785411784 litros**. No se intercambian galones imperiales, galones secos ni peso/volumen mediante una densidad implícita. Un saco siempre requiere contenido fijo configurado. El quintal identificado como `QQ100LB` equivale explícitamente a 100 lb.

## Datos y arquitectura

- Reutiliza `unidades_medida` y `producto_unidades`. Agrega equivalencia exacta, referencia, nombre, precio, código de barras, vigencia y versión a las presentaciones.
- Conserva cuatro decimales de cantidad en inventario. Las conversiones usan fracciones enteras y redondean al guardar el movimiento. Se rechazan cantidades inferiores a esa precisión.
- `venta_detalle` y `compra_detalle` conservan cantidad física base. `unidad_snapshot` registra identidad/versión de presentación, nombre, factor, cantidad comercial, cantidad base y precio.
- Totales comerciales usan cantidad y precio de la presentación. Inventario y costo de venta usan cantidad física base. Los reportes anteriores continúan leyendo cantidades base.
- Reutiliza las transacciones e idempotencia existentes de ventas/compras, los movimientos, la cola y la confirmación contable. No incorpora otro motor de inventario.
- Cotizaciones y proformas guardan la presentación en su revisión inmutable. Su PDF incluye el nombre de la presentación y su cantidad comercial. La conversión usa la revisión aceptada y conserva precios negociados. Crear o imprimir una oferta no mueve existencias.
- Configuración, catálogos y operaciones conservan alcance de empresa, sucursal, usuario y permisos existentes.

## Compatibilidad y reintentos

Las operaciones locales nuevas que contienen presentaciones usan `venta_unidades_v1` o `compra_unidades_v1`. Su procesamiento se dirige al Core existente. Un Cloud anterior rechaza el tipo desconocido antes de alterar inventario. La identidad UUID, clave idempotente y contenido de las colas anteriores no se reconstruyen.

Las operaciones antiguas sin presentación continúan representando unidades base. Los clientes anteriores no eliminan las presentaciones al omitir sus campos.

Una operación offline con snapshot antiguo se verifica contra la revisión del catálogo registrada por el servidor en auditoría. Si existe y coincide, se utiliza esa equivalencia original. Si no puede comprobarse, la operación permanece en conflicto con su identidad original. Un cliente no puede autorizar su propio factor. No eliminar el historial de configuración necesario para operaciones aún pendientes.

Las revisiones comerciales llevan `unitProtocol`. La migración agrega controles que impiden que código antiguo elimine ese marcador o convierta documentos con presentaciones ignorando el protocolo.

## Migraciones y actualización futura

1. Respaldar y verificar Cloud y bases locales antes de distribuir.
2. Aplicar las migraciones Cloud anteriores, hasta `0032`, y después **`0033_product_units.sql`**. Incluye controles de código de barras y de compatibilidad documental. Se prueba su reaplicación en una base temporal.
3. Actualizar Web/Cloud antes de distribuir Desktop. El editor consulta la disponibilidad completa del esquema.
4. Desktop aplica **SQLite 26**, después de 25, mediante el mecanismo existente de copia cifrada verificada. Agrega caché de unidades/presentaciones y snapshots; no elimina ni vuelve a generar la cola.
5. Sincronizar catálogos y verificar una venta y una compra de prueba antes de habilitar el puesto.

Estas instrucciones no autorizan ejecutar migraciones ni despliegues. La recuperación conserva la base cifrada, su material de recuperación y la cola; no se recomienda deshacer columnas ni ejecutar un binario anterior sobre una base nueva como mecanismo de recuperación.

Las ventas y compras sin presentaciones siguen funcionando antes de `0033`: sus inserciones omiten las columnas opcionales no utilizadas. La configuración y las operaciones con presentaciones permanecen deshabilitadas hasta completar la migración. Esta compatibilidad se prueba contra una base temporal sin `unidad_snapshot`.

## Verificación reproducible

Usar Node **26.13.0**, fijado por el proyecto, y entornos de prueba sin credenciales de producción.

Desde Web:

```powershell
node --import tsx --test tests/pos/*.test.ts
node --import tsx scripts/test-desktop-sync.mjs --units-only
node --import tsx scripts/test-desktop-sync.mjs --with-desktop
```

Desde Desktop:

```powershell
npm run typecheck
npm run smoke:offline
node scripts/build-commercial-test.mjs
node node_modules/electron/cli.js scripts/check-product-units-ui.cjs
npm run build
```

Los runners usan PostgreSQL temporal en localhost y perfiles SQLite cifrados de prueba. La prueba de migración 25→26 es una reconstrucción de esquema sintética con cola pendiente; no equivale a validar un instalador histórico. La prueba de dos dispositivos utiliza dos bases independientes, no dos computadoras físicas.

Casos cubiertos: kg/lb y galones; empaques enteros; precio propio; formulario incompleto; entradas/salidas; snapshots; cantidades agregadas de un mismo producto en presentaciones distintas; reintentos; doble solicitud; aislamiento; revisión aceptada; preservación de cola; reinicio; confirmación Cloud y regresiones de caja/contabilidad.

## Límites

- No cambia automáticamente la unidad de productos históricos. Cambiar una unidad ya definida o asignarla a un producto con movimientos requiere conciliación explícita.
- No incluye balanzas, tara, sacos de peso variable ni códigos de barras de peso variable.
- RFQ, órdenes y recepciones del módulo de abastecimiento conservan sus cantidades base actuales; no se agrega un selector de presentación a esos formularios en este incremento.
- Devoluciones existentes se calculan desde cantidades físicas y movimientos originales; no se reinterpretan con la equivalencia actual del catálogo.
- No agrega nuevas dependencias, integración fiscal, envío a DGI ni instaladores.
- Quedan pendientes pruebas físicas de instalación, periféricos e impresión real.
