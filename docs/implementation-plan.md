# Plan de implementación · Soroban Pulse

## Objetivo principal

Un desarrollador consulta TTL en Testnet o Mainnet, renueva en Testnet/Mainnet y depura XDR o hashes desde una web pública y desde su IDE con el mismo diagnóstico. Fase 1 / M1 exige TTL, Debugger, MCP y Cavos gasless/Kit. Fase 2 post-hackathon agrupa Event Explorer (M2) y Watchlist & Alerts (M3), con vigilancia TTL/fallos y Webhook/Telegram/Discord. Los números de etapa siguientes son el orden de ejecución, no fases de producto.

**Estado documentado, 2026-12-06.** La lectura TTL, el Debugger web/backend, las dos herramientas MCP locales, los contratos de Fase 2 y la navegación Soon están cerrados con evidencia en [state.md](../state.md). Existe URL pública y endpoint MCP remoto; `M1-18` sigue en curso por aceptación en clientes reales. `G2` está bloqueada por rechazo del patrocinio Cavos para TTL; una renovación pagada Varial en Testnet fue confirmada, sin acreditar gasless. `G9` espera la paridad fija desde Cursor y Claude Desktop. La renovación integrada, `G8` y `G3` siguen pendientes. Objetivo M1: 2026-12-08 según [milestones](../milestones.md).

**Revisión Cavos, 2026-12-07.** Dashboard, documentación vigente y SDK 0.7.0 contrastados: callbacks correctos, Testnet gratuito y rechazo `400 not_eligible` identificado por request ID. Saldo gas Stellar 0 XLM afecta la preparación de Mainnet, pero no explica el rechazo Testnet. No se observó un ajuste TTL en el dashboard; siguiente paso: respuesta del proveedor a [la consulta técnica](evidence/g2-cavos-support-request.md). [Evidencia](evidence/g2-cavos-dashboard-review.md). Las dependencias anteriores permanecen vigentes.

## Estructura y contratos pequeños

Primero completar `G0` (specs originales aprobadas) y `G1` (scaffolding). `G1` crea un workspace TypeScript con `packages/core`, `apps/web` y `apps/mcp-server`, configuración de red en servidor, RPC inyectable, TypeScript `strict`, lint/formato, scripts de install/typecheck/lint/build/test, API pública explícita y límites de importación comprobables. No se implementan flujos de producto en el scaffolding. Las ampliaciones del 2026-12-03 y 2026-12-04 proceden de peticiones explícitas del usuario. La última sustituye la restricción Mainnet solo lectura como requisito y añade las seis capacidades trazadas en [state.md](../state.md#cobertura-de-las-seis-capacidades); no acredita implementación ni reescribe evidencia histórica.

El core debe tener pocos módulos profundos: `ttl` concentra lectura, cotización y preparación; `debug` interpreta simulación e historial; `events` concentra decodificación, ingesta y consulta cuando llegue M2; `watch` concentra actividad y reglas cuando llegue M3. Su API pública se limita a los contratos de [core](../specs/core-sdk.md). Web y MCP son adaptadores: no duplican interpretación ni se importan mutuamente. M1-14 prepara las interfaces events/watch con ejemplos consumidores tipados y serializables, sin persistencia ni workers; M1-15 publica sus páginas informativas Scope of Work / Soon. Evitar carpetas `utils` genéricas, capas vacías y adaptadores que aparenten servicios futuros activos.

**Regla de corte.** Cada ticket en `state.md` entrega una capacidad observable en una sola superficie. Un ticket backend puede incluir una función core y su endpoint para probar el recorrido backend; un ticket frontend consume un endpoint ya cerrado y nunca cambia lógica backend. MCP tiene tickets separados por herramienta. Las condiciones de aprobación, scaffolding, compatibilidad y aceptación integral son puertas `G`, con criterio propio, no tickets horizontales. Toda fila enumera bloqueadores, specs y aceptación para que un agente nuevo la tome sin contexto previo. Todo frontend requiere leer la spec de UI e inspeccionar las imágenes citadas en su fila.

## Etapa 0 · Descubrir documentación y cerrar puertas iniciales

**Cómo sirve al objetivo principal:** confirma contratos, versiones y capacidad de firma antes de depender de ellos en la demo.

- **Puertas:** `G0`, `G1`, `G2` y `G8`. Revisar las specs frente a M1; registrar aprobación explícita. Crear estructura limpia según [arquitectura](../specs/architecture.md#poc--m1), no aplicaciones completas. Fijar versiones y comprobar con `G2` que `ExtendFootprintTTLOp` se simula sin authMode y Cavos firma/patrocina coste completo en ambas redes; comprobar Google/email y cuenta nueva activa sin seed phrase ni XLM del usuario. El fallback pagado no acredita gasless. Tras `M1-03`, `G8` comprueba que Stellar Wallets Kit conecta y firma la preparación Testnet/Mainnet con Freighter, LOBSTR, xBull y Albedo. Una limitación deja la puerta pendiente o bloqueada con evidencia. Preparar fixtures con red, ledger, contrato saludable/en riesgo, XDR de éxito/fallo y hash retenido.
- **Documentación y APIs permitidas:** [core · firmas](../specs/core-sdk.md), [RPC getLedgerEntries](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getLedgerEntries), [RPC simulateTransaction](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/simulateTransaction), [SDK Stellar](https://stellar.github.io/js-stellar-sdk/reference/network-rpc/), [CAP-0046-12](https://github.com/stellar/stellar-protocol/blob/master/core/cap-0046-12.md), [Cavos Kit](https://github.com/cavos-labs/kit) y [SDK MCP TypeScript](https://ts.sdk.modelcontextprotocol.io/v2/). `getLedgerEntries` expone `latestLedger` y `entries[].liveUntilLedgerSeq`; el SDK Stellar documenta `rpc.Server.getLedgerEntries`, `simulateTransaction`, `getTransaction` y `sendTransaction`; la integración fijada Cavos 0.7.0 usa `CavosProvider`/`useCavos` para conexión; sus métodos de firma Stellar se verifican en `G2`; MCP documenta `structuredContent`, `content` y `stdio`. Copiar las firmas de la **versión fijada**, no de memoria.
- **Verificación:** aprobación con autor/fecha; install, typecheck, lint, build, test mínimo y comprobación de límites de importación; fixture y versión registrados; petición/respuesta por red y respuesta Cavos reproducibles, con pagador y cobertura de activación/reservas si aplican.
- **Guardas:** la página RPC describe inicialmente solo InvokeHostFunction y también TTL/restauración en authMode, que debe omitirse en esas operaciones; resolver compatibilidad con versión fijada y prueba real por red. La spec cita `@modelcontextprotocol/sdk`, mientras documentación v2 presenta otros paquetes/rutas; fijar versión compatible o actualizar la spec. No suponer patrocinio ni exponer secretos.

## Etapa 1 · Consultar TTL

**Cómo sirve al objetivo principal:** muestra el riesgo de vencimiento sin exigir cuenta ni pago.

- **Tickets:** `M1-01` backend y `M1-02` frontend, en ese orden, seguidos de M1-13 backend (salud/días/horas) y M1-16 frontend (lectura automática al pegar y semáforo). El primero implementa `checkContractTtl(contractId)` y consulta HTTP; el segundo crea `/ttl` con dos ejemplos vivos, caso grabado etiquetado y tarjetas WASM/instancia. La revisión de `M1-02` exige además el resumen y comienzo de tarjetas visibles a 1366 × 768 px tras consultar. Cada ticket se cierra por su propia evidencia, sin implementar ambas superficies a la vez.
- **Referencias:** [core · TTL](../specs/core-sdk.md#ttl-y-extensión--m1), [web · TTL Guard](../specs/web-app.md#ttl-guard), [UI](../specs/ui-design.md), [dashboard](../design-refs/stellar-lab-dashboard.png).
- **Verificación:** backend prueba ledger inclusivo, riesgo de siete días, SAC, TTL dispares y clave omitida en ambas redes; frontend prueba lectura anónima, invalidación de respuestas tardías, teclado y 360 px.
- **Guardas:** omisión RPC no prueba archivado; no estimar días con cadencia fija ni mezclar ledgers; frontend no recalcula TTL.

## Etapa 2 · Cotizar y renovar en Testnet/Mainnet

**Cómo sirve al objetivo principal:** permite extender las claves correctas con coste y pagador explícitos, y comprobar el resultado on-chain.

- **Tickets:** `M1-13` salud y estimaciones backend, `M1-03` cotización/preparación backend, `M1-04` cotización y conexión Cavos frontend, `M1-05` envío/confirmación backend, `M1-06` firma Cavos frontend, `M1-11` conexión Stellar Wallets Kit frontend y `M1-12` firma wallet frontend. Las dependencias exactas están en `state.md`. Backend distingue `Critical` de `At risk`, usa `quoteExtendTtl` y `buildExtendTtlTx` para 30/90 días, una `ExtendFootprintTTL` y validación de red/operación/cuenta/plazo/preparación independiente del firmante. Las tarjetas ofrecen la acción directa, el costo aparece antes de confirmar y cada proveedor firma el XDR de la red seleccionada. Cavos debe completar una extensión patrocinada con cuenta nueva sin XLM propio; rechazo/pago alternativo con consentimiento separado se verifican aparte. Mainnet muestra confirmación de gasto/pagador/red; si hay fee-bump se valida interior y exterior según arquitectura.
- **Referencias:** [core · extensión](../specs/core-sdk.md#ttl-y-extensión--m1), [arquitectura · envío](../specs/architecture.md#red-identidad-y-envío), [web · Cavos](../specs/web-app.md#renovación-con-cavos), [UI](../specs/ui-design.md), [dashboard](../design-refs/stellar-lab-dashboard.png), [CAP TTL](https://github.com/stellar/stellar-protocol/blob/master/core/cap-0046-12.md), [Cavos · Stellar](https://github.com/cavos-labs/kit#quickstart--stellar).
- **Verificación:** `already_at_target`, recorte al máximo, datos insuficientes, XDR alterado y red/passphrase incorrectas rechazados; aceptación/rechazo de patrocinio y cancelación; hash confirmado por red y relectura antes/después por entrada.
- **Guardas:** `extendTo` es distancia, no ledger absoluto; hash pendiente no es éxito; fallo de relectura no borra el hash; cambio de pagador requiere nueva confirmación.

## Etapa 3 · Depurar transacciones

**Cómo sirve al objetivo principal:** hace visible la causa y evidencia de una invocación sin confundir historial con simulación actual.

- **Tickets:** `M1-07` backend y `M1-08` frontend. Backend implementa `simulateEnvelope(envelopeXdr)` y `getTransactionByHash(hash)` con API HTTP, diagnóstico determinista y datos de auth, llamadas, footprint y recursos con procedencia y diagnóstico HostError/auth/presupuesto/almacenamiento, árbol auth G/C con evidencia y modo record/enforce y llamadas anidadas cuando son observables; frontend crea `/debugger` compacto y cuatro tarjetas interactivas que consumen ese contrato, conservando origen, ledger y ausencias.
- **Referencias:** [core · depuración](../specs/core-sdk.md#depuración--m1), [web · Debugger](../specs/web-app.md#debugger), [UI](../specs/ui-design.md), [dashboard](../design-refs/stellar-lab-dashboard.png), [RPC getTransaction](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransaction).
- **Verificación:** éxito, HostError parcial, auth, XDR inválido, operación fuera de alcance, hash ausente, presupuesto/almacenamiento y RPC caído; firma validada/faltante/indeterminada, no inferida de una entrada auth. La interfaz conserva entrada y diferencia informes; teclado, zoom 200 % y contraste.
- **Guardas:** no resimular hash automáticamente, no inventar métricas ni mostrar presupuesto como consumo.

## Etapa 4 · Herramientas MCP

**Cómo sirve al objetivo principal:** el IDE obtiene el mismo diagnóstico serializable por un proceso local.

- **Tickets:** `M1-09` para `check_contract_ttl` y `M1-10` para `debug_soroban_xdr`, uno por capacidad. `M1-18` añade el transporte remoto Streamable HTTP y la documentación de conexión por URL, manteniendo `stdio` para instalaciones locales. Cada herramienta valida entrada, usa el core, devuelve `structuredContent` y resumen inglés en `content`. M1-09/10/18 verifican negociación/listado/ejecución con el cliente MCP oficial; G9 verifica las mismas herramientas en Claude Desktop y Cursor reales después de implementarlas y bloquea G3. Separar esta aceptación externa no reduce el alcance de la PoC.
- **Referencias:** [MCP · herramientas y arranque](../specs/mcp-server.md), [arquitectura](../specs/architecture.md#poc--m1), [SDK MCP TypeScript](https://ts.sdk.modelcontextprotocol.io/v2/).
- **Verificación:** Claude Desktop y Cursor pueden iniciar proceso `stdio` o conectarse al endpoint remoto Streamable HTTP, listar/ejecutar ambas herramientas en Testnet/Mainnet; instrucciones/versiones/configuración reproducibles por cliente, stdout solo protocolo en local, health/Bearer/CORS en remoto, paridad con backend en fixture y errores distinguibles.
- **Guardas:** no herramienta de firma en M1, no secretos en respuestas, no perder el objeto estructurado. Después, M1-17 actualiza el frontend /mcp con configuración de ambas redes, instrucciones por cliente y copia comprobable, sin mezclar UI en M1-09/10.

## Etapa 5 · Aceptar M1

**Cómo sirve al objetivo principal:** otra persona puede repetir la demostración desde URL pública e IDE.

- **Puerta:** `G3` integra evidencias de los tickets, despliega la web y ejecuta la aceptación de [milestones](../milestones.md), [web](../specs/web-app.md#aceptación-desde-una-url-pública), [UI](../specs/ui-design.md#estados-y-verificación) y [MCP](../specs/mcp-server.md#aceptación-y-siguiente-herramienta).
- **Verificación:** URL pública, dos ejemplos vivos y grabado etiquetado; hash confirmado con TTL antes/después para 30/90 días por red y ambas vías de firma; Cavos gasless con cuenta nueva sin XLM y login Google/email; Debugger éxito/auth/presupuesto/almacenamiento; Claude Desktop/Cursor con paridad core; interfaces Fase 2 exportadas (M1-14), sidebar /watchlist y /events con Scope of Work / Soon (M1-15), pegado TTL automático y semáforo (M1-16); teclado y 360 px. Todos los tickets M1 y G2/G8/G9 bloquean G3 explícitamente.
- **Guardas:** build o mock no equivalen a URL pública, transacción confirmada ni cliente MCP real.

## Etapa 6 · Eventos M2

**Cómo sirve al objetivo principal:** web e IDE consultan el mismo historial y conocen cobertura y huecos.

- **Tickets:** `M2-01` ingesta/decodificación genérica backend, `M2-05` enriquecimiento WASM Spec backend, `M2-02` API pública de consulta backend sin pago, wallet ni login obligatorio, `M2-03` consulta frontend y `M2-04` consulta MCP. Antes del frontend, `G4` amplía y aprueba la spec visual; `G5` acepta el hito.
- **Referencias:** [core · M2](../specs/core-sdk.md#interfaces-extensibles--m2-y-m3), [roadmap · M2](../specs/future-roadmap.md#m2--soroban-event-indexer--decoder), [MCP](../specs/mcp-server.md#aceptación-y-siguiente-herramienta), [RPC getEvents](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getEvents); frontend además [UI](../specs/ui-design.md) y la referencia de `design-refs` indicada en `state.md`.
- **Verificación:** dos páginas, interrupción/reanudación sin duplicados, entero grande, mapa no textual, parcialidad, página vacía cubierta y hueco; misma página/cursor/cobertura en web, API HTTP anónima documentada y MCP, con ScVal/WASM Spec y ausencia explícita de enriquecimiento.
- **Guardas:** no llamar cobertura a una ausencia de eventos con hueco, no convertir enteros grandes a `number`, no alterar orden dentro del ledger.

## Etapa 7 · Watcher M3

**Cómo sirve al objetivo principal:** los avisos explican por qué una actividad coincide y sobreviven a fallos de entrega.

- **Tickets:** `M3-01` detectar actividad backend, `M3-02` entregar webhook backend, `M3-03` entregar Telegram backend, `M3-04` gestionar suscripción frontend, `M3-05` guardar watchlist backend y `M3-06` gestionar watchlist frontend, `M3-07` vigilar TTL backend y `M3-08` entregar Discord backend. M3-01 consume watchlist; M3-02 espera también coincidencias TTL para entregar ambos tipos. M3-04 espera los tres adaptadores antes de ofrecer sus destinos. Guardar una dirección y activar alertas son acciones distintas. `G6` aprueba la vista antes del frontend; `G7` acepta el hito.
- **Referencias:** [core · M3](../specs/core-sdk.md#interfaces-extensibles--m2-y-m3), [roadmap · M3](../specs/future-roadmap.md#m3--wallet--transaction-watcher), [RPC getTransactions](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransactions); frontend además [UI](../specs/ui-design.md) y la referencia de `design-refs` indicada en `state.md`.
- **Verificación:** transferencia recibida por wallet no origen, invocación, evento e intento fallido; tres canales y alertas TTL WASM/instancia sin navegador abierto; reinicio y reintento con mismo ID, sondeo sin duplicados y recuperación/nueva caída con episodio nuevo; falla Discord/Telegram y otros canales, ingesta y sondeo continúan; aislamiento entre propietarios.
- **Guardas:** no llamar completada a una transferencia fallida; no inferir participantes sin operación/evento; no cambiar ID al reintentar.

## Etapa final · Verificación y relevo

**Cómo sirve al objetivo principal:** cada hito queda comprobable por un agente nuevo y no depende de memoria de chat.

Contrastar cada ticket con las specs y versiones de API fijadas, buscar parámetros inventados, ejecutar sus pruebas y recorrido de aceptación, registrar evidencia en `state.md` y dejar relevo con `pulse-handoff`. Verificar dependencias, enlaces locales y `git diff --check`. No marcar `hecho` por una spec, mock o simulación cuando el criterio exige red real.

## Fuera de estos hitos

Restauración y claves `Persistent`, renovación automática, CLI/Localnet y construcción XDR mediante MCP permanecen en [capacidades posteriores](../specs/future-roadmap.md#capacidades-posteriores).
