import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
export async function checkMobile({db,s,sql,user,branch,warehouse,product,method,account,cash,open,day,device1,device2,accounts,CUENTAS_CLAVE}){
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'arca-mobile-cloud-')),other=randomUUID(),customer=randomUUID(),supplier=randomUUID(),card=randomUUID(),bank=randomUUID();
 await db.insert(s.productos).values({id:other,empresaId:user.empresaId,sku:'MOBILE-OTHER',nombre:'Otro producto móvil',precioBase:'6',costoPromedio:'2'});
 const base=randomUUID(),presentation=randomUUID();
 await db.insert(s.unidadesMedida).values({id:base,empresaId:user.empresaId,codigo:'MOBILE-UND',nombre:'Unidad móvil',esBase:true});
 await db.update(s.productos).set({unidadBaseId:base}).where(sql`id=${other}::uuid`);
 await db.insert(s.productoUnidades).values({id:presentation,productoId:other,unidadId:base,nombre:'Empaque QA',factor:'1',factorExacto:'1',precioVenta:'6',soloEnteros:true});
 await db.insert(s.existencias).values({empresaId:user.empresaId,productoId:other,almacenId:warehouse,cantidad:'100'});
 await db.insert(s.clientes).values({id:customer,empresaId:user.empresaId,nombre:'Cliente crédito móvil',limiteCredito:'1000',diasCredito:15});
 await db.insert(s.proveedores).values({id:supplier,empresaId:user.empresaId,razonSocial:'Proveedor móvil',diasCredito:15});
 await db.insert(s.cuentasFinancieras).values({id:bank,empresaId:user.empresaId,sucursalId:branch,tipo:'banco',nombre:'Banco QA',moneda:'NIO',cuentaContableId:accounts.get(CUENTAS_CLAVE.BANCOS)??accounts.get('1103')});
 await db.insert(s.formasPago).values({id:card,empresaId:user.empresaId,codigo:'TAR',nombre:'Tarjeta',cuentaFinancieraId:bank});
 for(const key of ['ventas.crear','ventas.ver','compras.crear','inventario.ajustar']){
  const id=randomUUID();await db.insert(s.permisos).values({id,clave:key,modulo:key.split('.')[0],descripcion:'Permiso de prueba móvil'}).onConflictDoNothing();
  const [permission]=await db.execute(sql`select id from permisos where clave=${key}`);await db.insert(s.rolPermisos).values({rolId:user.rolId,permisoId:permission.id}).onConflictDoNothing();
 }
 const bcrypt=(await import('bcryptjs')).default;await db.update(s.usuarios).set({passwordHash:await bcrypt.hash('mobile-isolated-test-only',10)}).where(sql`id=${user.id}::uuid`);
 const {POST:login}=await import('../app/api/desktop/login/route.ts'),{POST:push}=await import('../app/api/sync/route.ts'),{POST:pull}=await import('../app/api/sync/pull/route.ts');
 const request=(url,data)=>new Request('https://arca.test'+url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 const loginDevice=async device=>{
  const response=await login(request('/api/desktop/login',{email:user.email,password:'mobile-isolated-test-only',deviceId:device,clientProfile:'mobile-v1'}));assert.equal(response.status,200);const data=await response.json();assert.equal(data.bootstrap,null);
  const initial=await pull(request('/api/sync/pull',{deviceId:device,clientProfile:'mobile-v1',auth:{userId:data.user.id,empresaId:data.user.empresaId,deviceId:device,sucursalIds:data.sucursales.map(s=>s.id),...data.grant}}));assert.equal(initial.status,200);data.bootstrap=(await initial.json()).bootstrap;
  assert.equal(data.bootstrap.rrhh?.asistencia,undefined);assert.equal(data.bootstrap.settings?.usuarios,undefined);assert.equal(data.bootstrap.catalogStats.productos_activos,2);return data;
 };
 const fixture={root,branch,warehouse,product,other,method,card,supplier,customer,account,day,session:open.entityId,device_a:device1,device_b:device2,login_a:await loginDevice(device1),login_b:await loginDevice(device2)};
 const legacyResponse=await login(request('/api/desktop/login',{email:user.email,password:'mobile-isolated-test-only',deviceId:device1}));
 assert.equal(legacyResponse.status,200);const legacy=await legacyResponse.json();assert.ok(legacy.bootstrap);assert.equal(legacy.bootstrap.productos.length,2);
 const legacyAuth={userId:legacy.user.id,empresaId:legacy.user.empresaId,deviceId:device1,sucursalIds:legacy.sucursales.map(s=>s.id),...legacy.grant};
 const legacyPull=await pull(request('/api/sync/pull',{deviceId:device1,auth:legacyAuth,cursor:legacy.bootstrap.serverCursor}));assert.equal(legacyPull.status,200);assert.equal((await legacyPull.json()).bootstrap.delta,true);
 const {posLineAmounts,posSaleAmounts}=await import('../lib/pos-money.ts');
 fixture.golden=[{cantidad:1.25,precioUnitario:52.992,descuento:0.10,tasa:0.15},{cantidad:3,precioUnitario:0.335,descuento:0,tasa:0.15}];
 const goldenLines=fixture.golden.map(line=>({...line,...posLineAmounts(line)}));
 fixture.goldenAmounts=posSaleAmounts(goldenLines);
 const fixtureFile=path.join(root,'fixture.json');await fs.writeFile(fixtureFile,JSON.stringify(fixture));
 const mobile=path.resolve('../Arca Movil');
 const flutterRoot=process.env.ARCA_FLUTTER_SDK??'C:/src/flutter-arca-3.50.3';
 const dart=process.env.ARCA_DART_EXE??path.join(flutterRoot,'bin/cache/dart-sdk/bin/dart.exe');
 const run=phase=>new Promise((resolve,reject)=>{
  const child=spawn(dart,['--packages='+path.join(flutterRoot,'packages/flutter_tools/.dart_tool/package_config.json'),path.join(flutterRoot,'bin/cache/flutter_tools.snapshot'),'test','--no-pub','--concurrency=1','test/cloud_bridge_test.dart','--reporter','expanded'],{cwd:mobile,windowsHide:true,stdio:'inherit',env:{...process.env,ARCA_MOBILE_FIXTURE:fixtureFile,ARCA_MOBILE_PHASE:phase}});
  child.on('error',reject);child.on('close',code=>code===0?resolve():reject(Error(`Dart Cloud bridge ${phase}: ${code}`)));
 });
 await run('create');const operations=JSON.parse(await fs.readFile(path.join(root,'operations.json'),'utf8'));
 const auth=device=>{const value=fixture['login_'+device];return {userId:value.user.id,empresaId:value.user.empresaId,deviceId:fixture['device_'+device],sucursalIds:value.sucursales.map(s=>s.id),...value.grant};};
 const send=async device=>{const response=await push(request('/api/sync',{deviceId:fixture['device_'+device],auth:auth(device),operations:operations[device]}));assert.equal(response.status,200);const result=await response.json();assert.deepEqual(result.errors,[]);assert.deepEqual(result.conflicts,[]);assert.equal(result.accepted.length,operations[device].length);return result;};
 const retrySale=operations.a.find(op=>op.entityType==='venta'),originalWire=JSON.stringify(retrySale);
 const recoveryState=async()=>[...await db.execute(sql`select (select count(*)::int from ventas where empresa_id=${user.empresaId}::uuid) sales,(select count(*)::int from pagos_venta p join ventas v on v.id=p.venta_id where v.empresa_id=${user.empresaId}::uuid) payments,(select count(*)::int from movimientos_inventario where empresa_id=${user.empresaId}::uuid) movements,(select count(*)::int from facturas where empresa_id=${user.empresaId}::uuid) invoices,(select count(*)::int from asientos_contables where empresa_id=${user.empresaId}::uuid) journals,(select count(*)::int from desktop_operations where empresa_id=${user.empresaId}::uuid) receipts,(select sum(cantidad)::text from existencias where empresa_id=${user.empresaId}::uuid) stock`)];
 const beforeClosed=await recoveryState();
 await db.execute(sql`update periodos_contables set estado='cerrado' where empresa_id=${user.empresaId}::uuid`);
 const blockedResponse=await push(request('/api/sync',{deviceId:device1,auth:auth('a'),operations:[retrySale]}));assert.equal(blockedResponse.status,200);
 const blocked=await blockedResponse.json();assert.equal(blocked.accepted.length,0);assert.match(JSON.stringify(blocked),/per[ií]odo.*cerrado/i);assert.deepEqual(await recoveryState(),beforeClosed);
 await db.execute(sql`update periodos_contables set estado='abierto' where empresa_id=${user.empresaId}::uuid`);
 assert.equal(JSON.stringify(retrySale),originalWire);
 fixture.result_a=await send('a');await send('a');
 assert.equal((await db.execute(sql`select count(*)::int n from ventas where empresa_id=${user.empresaId}::uuid and id=${retrySale.entityId}::uuid`))[0].n,1);
 console.log(JSON.stringify({closedPeriodRecoverySameIdentity:true,closedPeriodRollbackAllEffects:true,retryAfterReopenSingleSale:true}));
 const newSession=randomUUID();const {applyDesktopOperation}=await import('../lib/desktop-operations.ts');
 await applyDesktopOperation(user,device1,[branch],{id:randomUUID(),idempotencyKey:randomUUID(),entityType:'sesion_caja',entityId:newSession,operation:'create',empresaId:user.empresaId,sucursalId:branch,usuarioId:user.id,dependsOn:[],payload:{cajaId:cash,fondoInicial:0}});
 fixture.result_b=await send('b');await send('b');
 assert.equal((await db.execute(sql`select count(*)::int n from ventas where empresa_id=${user.empresaId}::uuid`))[0].n,4);
 assert.equal(Number((await db.execute(sql`select sum(cantidad) n from existencias where empresa_id=${user.empresaId}::uuid and producto_id=${product}::uuid`))[0].n),4995);
 assert.equal(Number((await db.execute(sql`select monto_final_esperado n from sesiones_caja where id=${open.entityId}::uuid`))[0].n),22);
 assert.equal((await db.execute(sql`select sesion_caja_id from ventas where id=${operations.b.find(o=>o.entityType==='venta').entityId}::uuid`))[0].sesion_caja_id,open.entityId);
 assert.ok((await db.execute(sql`select count(*)::int n from caja_revisiones where sesion_id=${open.entityId}::uuid`))[0].n>0);
 const wrong={...auth('a'),signature:'0'.repeat(64)};assert.equal((await push(request('/api/sync',{deviceId:device1,auth:wrong,operations:operations.a}))).status,401);
 for(const device of ['a','b']){const response=await pull(request('/api/sync/pull',{deviceId:fixture['device_'+device],auth:auth(device),clientProfile:'mobile-v1',pendingKeys:operations[device].map(o=>o.idempotencyKey)}));assert.equal(response.status,200);fixture['pull_'+device]=await response.json();}
 await fs.writeFile(fixtureFile,JSON.stringify(fixture));await run('verify');
 // Same Dart queue and existing Cloud financial core: partial payments from two devices.
 fixture.finance_cxc=String((await db.execute(sql`select id from cuentas_por_cobrar where empresa_id=${user.empresaId}::uuid`))[0].id);
 fixture.finance_cxp=String((await db.execute(sql`select id from cuentas_por_pagar where empresa_id=${user.empresaId}::uuid`))[0].id);
 fixture.finance_session=newSession;
 await fs.writeFile(fixtureFile,JSON.stringify(fixture));await run('finance-create');
 const finance=JSON.parse(await fs.readFile(path.join(root,'finance-operations.json'),'utf8'));
 for(const device of ['a','b']){
  const sendFinance=async()=>{const response=await push(request('/api/sync',{deviceId:fixture['device_'+device],auth:auth(device),operations:finance[device]}));assert.equal(response.status,200);const value=await response.json();assert.deepEqual(value.errors,[]);assert.deepEqual(value.conflicts,[]);assert.equal(value.accepted.length,finance[device].length);return value;};
  fixture['finance_result_'+device]=await sendFinance();await sendFinance();
 }
 assert.equal(Number((await db.execute(sql`select saldo from cuentas_por_cobrar where id=${fixture.finance_cxc}::uuid`))[0].saldo),0);
 assert.equal(Number((await db.execute(sql`select saldo from cuentas_por_pagar where id=${fixture.finance_cxp}::uuid`))[0].saldo),2);
 assert.equal(Number((await db.execute(sql`select count(*)::int n from abonos_cliente where empresa_id=${user.empresaId}::uuid`))[0].n),2);
 assert.equal(Number((await db.execute(sql`select count(*)::int n from pagos_proveedor where empresa_id=${user.empresaId}::uuid`))[0].n),1);
 for(const device of ['a','b']){const response=await pull(request('/api/sync/pull',{deviceId:fixture['device_'+device],auth:auth(device),clientProfile:'mobile-v1',pendingKeys:finance[device].map(o=>o.idempotencyKey)}));assert.equal(response.status,200);fixture['finance_pull_'+device]=await response.json();}
 await fs.writeFile(fixtureFile,JSON.stringify(fixture));await run('finance-verify');
 // Support submissions are append-only and idempotent, scoped to the authenticated device.
 const {POST:support}=await import('../app/api/desktop/support/route.ts');
 const report={id:randomUUID(),sucursalId:branch,operacionId:operations.a[0].id,documentoId:operations.a[0].entityId,tipo:'venta',estado:'CONFLICT',error:'Periodo cerrado token=must-not-be-stored',intentos:1,version:'0.1.3'};
 const supportRequest=data=>support(request('/api/desktop/support',{deviceId:device1,auth:auth('a'),report:data}));
 assert.equal((await supportRequest(report)).status,200);assert.equal((await supportRequest(report)).status,200);
 const [incident]=await db.execute(sql`select datos_despues from auditoria where id=${report.id}::uuid and empresa_id=${user.empresaId}::uuid`);
 assert.ok(!JSON.stringify(incident).includes('must-not-be-stored'));
 assert.equal((await supportRequest({...report,sucursalId:randomUUID()})).status,400);
 assert.equal((await supportRequest({...report,error:'Different immutable report'})).status,400);
 assert.equal((await db.execute(sql`select count(*)::int n from auditoria where id=${report.id}::uuid`))[0].n,1);
 console.log(JSON.stringify({mobileDeferredLogin:true,mobilePartialCollectionAndPayment:true,mobileFinanceTwoDeviceRetry:true,mobileSupportIdempotencyAndScope:true,mobileActualLogin:true,mobileDartWireProtocol:true,mobileTwoDevicesOffline:true,mobileFiveUnitsConsumed:true,mobileMixedCashOnly:true,mobileLateTurnARespected:true,mobilePurchaseAndAdjustment:true,mobileDuplicatePush:true,mobileReceiptHashAndFinalProjection:true,root}));
}
