# G2 · compatibilidad TTL/Cavos · 2026-12-04

## Resultado observado

- Stellar SDK 17.5.0 simula `extendFootprintTtl` sin `authMode` en ambas redes. [Respuesta RPC y peticiones XDR sin firmas](g2-ttl-simulation.json).
- Testnet: ledger 6081582, Contract ID `CAYPAQDKNWMHRATKU5DQ327VDHVRSIVK7UGVWT2A5SUZCUFTLUHXH2JA`, footprint WASM e instancia; `minResourceFee=673644167` stroops para `extendTo=3110399` (máximo de red menos uno).
- Mainnet: ledger 65829087, SAC XLM `CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA`, footprint de instancia; `minResourceFee=51990` stroops. SAC no tiene WASM separado.
- Las dos peticiones carecen de firmas. No se envió ninguna extensión, ni se gastó XLM Mainnet. Una simulación no acredita extensión confirmada.

## Cavos 0.7.0 instalado

El paquete de `apps/web/node_modules/@cavos/kit` declara y contiene `CavosStellar.signXdr(unsignedXdr)`, que firma un XDR externo sin enviarlo, y `create()` para activar la cuenta. `signTransaction(amount, destination)` es un builder de pago: no debe usarse como firmante XDR genérico.

`StellarRelayer` declara `getSource()` y `submit(kind, transactionXdr)`. La ruta interna de invocación Soroban firma, construye fee-bump y llama a `submit("soroban", feeBumpXdr)`. La documentación de ese gate se refiere a invocación; no se ha probado que acepte una extensión TTL. El SDK de Cavos incluye Stellar SDK 16.x, frente a 17.5.0 del core: intercambiar XDR serializado y comprobar bytes/firmas, sin asumir compatibilidad entre objetos de ambas versiones.

En la comprobación inicial no existían archivos `.env`/`.env.local` en raíz ni `apps/web`, ni app ID Cavos en el entorno del proceso. Solo se verificó presencia, sin registrar valores. El [README del proveedor](https://github.com/cavos-labs/kit#quickstart--stellar) describe reservas y fee-bump patrocinados; no demuestra la política de una app concreta para TTL.

## Configuración y modal development · continuación

El usuario aportó un app ID público de development. Se configuró en el archivo local ignorado junto a `NEXT_PUBLIC_CAVOS_ENVIRONMENT=development`; `cavos-connection.tsx` admite únicamente development/production y pasa el entorno al proveedor. No se guardan credenciales en esta evidencia.

En navegador aislado Playwright `ttl2`, `http://localhost:3000/ttl`, Testnet: `Continue without wallet` abre el diálogo real `Sign in to SOROBAN PULSE` con `Continue with Google`, `Continue with email` y Apple. Se inspeccionó visualmente y se cerró sin pulsar proveedores ni iniciar sesión. Captura: `output/playwright/g2-cavos-development-modal.png`. Abrir el diálogo no acredita autenticación, cuenta activada, firma ni patrocinio.

Paso manual pendiente: abrir la web, pulsar `Continue without wallet`, elegir `Continue with Google` o `Continue with email` y completar la autenticación con la cuenta propia del usuario. Después devolver el control para inspeccionar dirección/activación y continuar pruebas de XDR/relayer. Google y email requieren pruebas separadas. No se solicita una seed ni se introducen credenciales ajenas. Aún no se han firmado ni enviado extensiones.

## Condición de desbloqueo

El 2026-12-05 el usuario informó que Google OAuth iniciado desde `/mcp` devolvió HTTP 500 con `redirect_uri is not registered for this app`. La petición llevaba `redirect_uri=http://localhost:3000/mcp` y el app ID de development configurado. Por tanto, aún no se completó el login; la acción manual siguiente es registrar **esa URL completa** como redirect permitido en la app Cavos de development, repetir el login desde `/mcp` y comunicar el resultado sin compartir tokens, códigos ni credenciales. Si se inicia el login desde otra ruta, comprobar y registrar también el `redirect_uri` exacto de esa petición. Este error de configuración no demuestra nada sobre firma ni patrocinio TTL.

Actualización del usuario, 2026-12-05: el login por email sí funciona; Google y Apple fallan con el rechazo de callback. Apple desde `/` envió `redirect_uri=http://localhost:3000/` y obtuvo el mismo HTTP 500. Google también falló desde `/`, aunque no se registró en el chat su petición completa. Por ello no basta añadir `/mcp`: comprobar que la app **development** del ID usado incluye `http://localhost:3000/` y `http://localhost:3000/mcp` en **Dashboard → App → Settings → Callback URLs**, una URL exacta por línea. La [guía oficial Cavos](https://docs.cavos.xyz/llms-full.txt) distingue esta lista de los orígenes permitidos del vault y señala que una lista vacía también rechaza OAuth. Tras guardar, el usuario repite Google y Apple desde `/` y comunica resultado sin códigos ni tokens. El éxito de email se atribuye al reporte del usuario; no demuestra activación, firma ni patrocinio.

Capturas posteriores del usuario, 2026-12-05: el modal muestra Google OAuth rechazado con el mismo error. En Settings, la primera Callback URL visible es `http://localhost:3000` **sin** la `/` que envía el SDK desde la portada; los Allowed web origins visibles contienen rutas `/watchlist`, `/events` y `/mcp`, aunque allí corresponde el origen `http://localhost:3000`. Acción manual: corregir la Callback URL de la raíz a `http://localhost:3000/`, mantener la de `/mcp` si se usa, dejar el origen local sin rutas, **guardar** y repetir Google/Apple. La captura no acredita guardado ni muestra todas las líneas. La guía aclara además que ambas listas son por app, no por entorno.

Completar login Google y email con el app ID configurado, activación de cuenta nueva sin XLM, firma XDR TTL, aceptación del relayer para inclusión/recursos/renta y rechazo controlado. Requiere hash confirmado y relectura TTL por red. La comprobación Mainnet deberá respetar la confirmación de coste/red/pagador de la aplicación. Hasta completar esa evidencia, G2 no habilita M1-03; su estado operativo se mantiene en `state.md`.

## Reproducción

```powershell
node scripts/probe-ttl-compatibility.mjs
```

Es una consulta/simulación sin firma ni envío. Guarda evidencia pública y no guarda endpoints configurados. Los proveedores pueden limitar consultas; el script reintenta HTTP 429 de forma acotada.

## Fixture M1-02

Se creó una SAC desechable Testnet con cuenta efímera y faucet, sin persistir seed ni usar cuentas del usuario. Su TTL inicial observado es menor de siete días. [ID, hash, ledger y lectura](testnet-ttl-example.json).

```powershell
node scripts/create-testnet-ttl-example.mjs --create
```

Este segundo comando **sí crea una cuenta/contrato Testnet nuevo**; la red se fija en código y se comprueba su passphrase. La fixture existente puede leerse por su ID sin repetir la creación. Tras expirar o extenderse deja de demostrar riesgo; consultar siempre el ledger actual.

## Continuación · 2026-12-05 · activación manual pendiente

Usuario confirmó OAuth corregido. Opera en localhost:3000 mostró sesión Cavos activa, también tras recargar. El panel local Account status, añadido en apps/web/app/cavos-connection.tsx para el entorno development, mostró Testnet, SDK status undeployed y Not created (SDK). La wallet tradicional sigue mostrando Connect wallet. No se infiere activación a partir del login.

Se preparó el botón manual Activate Testnet account: llama exclusivamente a CavosStellar.create() cuando tanto la red de Pulse como la del SDK son Testnet. No se pulsó. Solicita activación por el patrocinador configurado, sin pago ni extensión TTL; coste esperado del usuario 0 XLM sujeto a aceptación. No hay activación Mainnet ni firma/envío TTL en este panel.

Verificación: typecheck web, ESLint focal, Prettier y build web pasaron. Panel inspeccionado en Opera; dirección pública y estado visibles, botón manual preparado. No se completó QA móvil. Servidor compilado reiniciado en puerto 3000; sesión conservada. Consulta de documentación vigente bloqueada por fallo de revisión automática de permisos (límite de uso); se usó referencia local y declaraciones del SDK 0.7.0. G2 sigue bloqueada hasta activación/firma/patrocinio con evidencia por red; M1-03 y G8 no iniciados.

Próximo paso manual: en http://localhost:3000/, Testnet, Account status → Activate Testnet account. Compartir solo estado final o error, nunca códigos/seed. Esperado ready y Created (SDK); después comprobar on-chain y preparar la prueba TTL. Esta activación no cierra G2 por sí sola.

## Activación confirmada y preparación TTL · 2026-12-05

El usuario completó create() manualmente y reportó ready / Created (SDK). Horizon Testnet confirmó GDUEBMWTEKPSDO4QQMEQYH47JO6N332GWVJ6FSBJLNFLKIWBVKESLQUM, last_modified_ledger 6101018, balance nativo 0.0000000 XLM y num_sponsored=3. El panel también mostró ready tras recarga. No demuestra todavía renovación TTL patrocinada.

Se añadió un harness local G2 (g2-probe.ts/g2-probe-panel.tsx) con preparación generada por scripts/prepare-g2-testnet.mjs. No es M1-03 ni habilita renovación general. Fija Testnet, cuenta anterior y una instancia SAC de prueba CDVE…R5ZMZ; extendTo 518400 ledgers, sin equivalencia prometida de días. Simulación sin authMode en ledger 6101094: TTL anterior 6202562, fee recursos 423356 stroops e inclusión 100. [Preparación pública sin firma](g2-testnet-preparation.json).

Opera cargó el archivo y consultó el fee payer real: GBO7ZPULN6JT3LJHGGWK22D3PO76AR6PGOQCAMKBVCQZPD4CTZGYV45D. Máximo exterior calculado 423556 stroops (0.0423556 XLM Testnet); coste esperado del usuario 0 si el patrocinador acepta. Preparación expira 2026-12-05 22:22:02 CST. El agente solo pulsó Load TTL preparation (read only). No firmó ni envió.

Botones manuales separados: Sign TTL probe (no submission), después Request sponsorship and submit Testnet. La firma debe preservar hash/body y satisfacer el umbral observado con verificación Ed25519. El exterior mantiene red/pagador/coste revisados, sin fallback pagado. Tras intentar envío se conserva hash y se impide reintentar en ese panel; resultado ambiguo exige consultar hash antes de recargar/repetir. La aceptación del relayer aún exige confirmación RPC y relectura TTL independientes.

Validación: 6/6 pruebas en node --import tsx --test scripts/g2-probe.test.ts (cuenta/red/expiración/coste/hash/firma/alteración); typecheck web, ESLint focal y build web pasan. Panel real inspeccionado; submit deshabilitado antes de firma. Servidor puerto 3000 reiniciado con acceso RPC. Consulta vigente de docs.cavos.xyz/llms-full.txt pasó HTTP 200 (311989 bytes), superado el fallo de permisos anterior. G2 queda pendiente de intervención manual, M1-03 y G8 no iniciados.

## Rechazo real y caducidad posterior · 2026-12-06

El usuario reportó HTTP400 Transaction not eligible for sponsorship al pulsar envío. El harness solo llega al relayer tras verificar la firma y cuerpo idéntico; no se conserva XDR firmado. Hash exterior calculado: 7c7094e00751cb35f5e590fc4c277e3e8a0216b9bab556d9e9b88f2f4fe52aa9. Ese hash se calcula antes del envío y no es un recibo de aceptación.

Comprobación independiente 2026-12-06 09:47 CST: RPC ledger6109683 devuelve NOT_FOUND para ese hash y el interior e5762ae77cc34ae73cb33fb933c0846836db3609aa3897e12b87befc339661b3. La ventana RPC incluye el intento. Cuenta conserva secuencia26203672782307328, saldo0 y reservas patrocinadas3; TTL instancia conserva6202562. No hay evidencia de ejecución ni cargo de este intento. [Respuesta completa](g2-testnet-rejection.json).

La documentación oficial vigente llms-full.txt se consultó de nuevo: describe patrocinio de invocaciones Soroban con kind=soroban y rechazo400 por no elegibilidad; no promete ExtendFootprintTTL. El error no permite distinguir definitivamente restricción de operación, política de app o validación del envelope. No se prueba otro kind para sortear el gate. Se necesita respuesta del proveedor sobre la vía admitida; [consulta técnica lista para enviar](g2-cavos-support-request.md), no enviada por el agente.

La preparación caducó después del rechazo. No se regeneró ni se pidió otra firma: el JSON local marca sponsorshipBlocked; validateG2Probe muestra primero el bloqueo del patrocinador y el generador se detiene antes de hacer consultas. Evidencia original sin firma conservada en docs.7/7 pruebas pasan, ESLint focal y build web pasan. G2 continúa bloqueada; M1-03/G8 no se inician por dependencias. Próximo paso: usuario consulta Cavos y comparte respuesta específica sobre ExtendFootprintTTL Testnet/Mainnet; después revisar integración y preparar un intento nuevo autorizado.
