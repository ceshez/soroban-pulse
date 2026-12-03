# State · ledger de Soroban Pulse

**Primera lectura obligatoria antes de implementar.** Después lee [AGENTS.md](AGENTS.md), el [plan](docs/implementation-plan.md), [milestones](milestones.md), el [relevo](docs/memory.md) y las specs de la fila elegida. Este archivo gobierna dependencias, responsables, estado y evidencia; las specs gobiernan contratos y decisiones.

## Estado vigente

| Campo | Valor |
|---|---|
| Actualizado | 2026-12-02 · revisión del ledger |
| Fase | M1 · primer backend en curso |
| Próxima acción | `M1-02` · consultar TTL/frontend |
| Objetivo | M1 · PoC pública · 2026-12-08 |
| Implementación observada | `G1` y `M1-01` verificados: lectura TTL real y API anónima en Testnet y Mainnet; sin URL pública ni transacción Testnet todavía. |
| Riesgo abierto | Probar simulación `ExtendFootprintTTL`, firma y patrocinio Cavos con las versiones elegidas (`G2`). |

## Protocolo entre sesiones

1. Lee este archivo primero. Toma una fila `pendiente` solo si **todos** sus bloqueadores figuran `hecho`. Lee las specs indicadas, el plan y el estado de git. Las puertas `G` son condiciones previas o de hito, no tickets de producto; `G1` es el scaffolding inicial.
2. Reserva la fila: pásala a `en curso` y escribe agente/chat, rama o worktree y hora local en `Responsable`. Solo un responsable activo; no declares caducada una reserva ajena por antigüedad.
3. Cada ticket implementa una capacidad comprobable en una sola superficie: backend, frontend o MCP. Backend puede incluir core y adaptador HTTP, pero nunca UI. Frontend consume un contrato backend cerrado y no cambia su lógica. Core concentra lógica en pocos módulos profundos (`ttl`, `debug`, `events`, `watch`) con interfaces pequeñas; evita capas sin consumidor.
4. Para frontend, inspecciona **visualmente** las imágenes de la fila y `specs/ui-design.md` antes de editar. Cierra cualquier fila solo con todos sus criterios observados y evidencia reproducible: comando/resultado, archivo/prueba, URL/recorrido o hash/red/ledger/lecturas. Un mock no demuestra una operación real.
5. Ante contradicción o bloqueo, marca `bloqueado` con causa, prueba y condición de desbloqueo. Al cerrar, actualiza próxima acción y añade un movimiento. Entrega el relevo en [memoria](docs/memory.md) mediante `pulse-handoff`; integra movimientos de worktrees sin borrarlos.

**Estados:** `pendiente` · `en curso` · `bloqueado` · `hecho`. `Responsable` y `Evidencia` comienzan en `—`. Cada fila incluye lecturas, bloqueadores y cierre para que un agente nuevo pueda tomarla sin contexto de chat. No infieras aprobaciones por silencio.

## Puertas previas y de hito

| ID · alcance | Bloqueadores | Specs/lecturas | Estado | Responsable | Aceptación | Evidencia |
|---|---|---|---|---|---|---|
| `G0` · aprobación M0 | — | [milestones](milestones.md), [arquitectura](specs/architecture.md), [core](specs/core-sdk.md), [web](specs/web-app.md), [UI](specs/ui-design.md), [MCP](specs/mcp-server.md), [roadmap](specs/future-roadmap.md) | hecho | usuario · chat actual · 2026-12-02 22:08 CST | Seis specs revisadas frente a M1; quién aprobó, cuándo y conflictos abiertos/resueltos registrados. | Usuario aprobó explícitamente las seis specs en este chat, 2026-12-02 22:08 CST. Revisión frente a M1: sin conflicto documental impeditivo; compatibilidad `ExtendFootprintTTL`/Cavos y versión SDK MCP pendientes de comprobación en `G2`/`G1`. |
| `G1` · scaffolding | G0 | [arquitectura](specs/architecture.md), [core](specs/core-sdk.md), [MCP](specs/mcp-server.md), [estructura](docs/implementation-plan.md#estructura-y-contratos-pequeños) | hecho | Codex · chat actual · `main` · 2026-12-02 22:09–22:18 CST | Workspace TS con `packages/core`, `apps/web`, `apps/mcp-server`; módulos iniciales `ttl`/`debug`, adaptadores y RPC inyectable; `strict`, lint/formato, API pública y límites de importación configurados; versiones/entorno documentados; install, typecheck, lint, build y test mínimo pasan. | `npm install` (265 packages); `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build`, `npm test` (1/1) pasaron 2026-12-02 22:18 CST. Versiones fijadas en `package.json`/`package-lock.json`; entorno en `.env.example`; API pública en `packages/core/src/index.ts`. |
| `G2` · compatibilidad TTL | G1 | [arquitectura](specs/architecture.md), [core](specs/core-sdk.md), [web](specs/web-app.md), [CAP TTL](https://github.com/stellar/stellar-protocol/blob/master/core/cap-0046-12.md), [Cavos](https://github.com/cavos-labs/kit) | pendiente | — | Prueba Testnet registra versión, petición/respuesta de `ExtendFootprintTTL`, XDR firmado por Cavos, patrocinio aceptado o rechazado, red/ledger/fixture. | — |
| `G3` · aceptación M1 | M1-02, M1-06, M1-08, M1-09, M1-10 | [milestones](milestones.md), [web](specs/web-app.md), [UI](specs/ui-design.md), [MCP](specs/mcp-server.md) | pendiente | — | URL pública y MCP local cumplen M1; hash Testnet confirmado con TTL antes/después; ejemplos vivos y grabado etiquetado; Mainnet solo lectura, teclado y móvil verificados. | — |
| `G4` · diseño M2 | G3 | [roadmap](specs/future-roadmap.md), [web](specs/web-app.md), [UI](specs/ui-design.md), [inspo.jpg](design-refs/inspo.jpg), [inspo2.jpg](design-refs/inspo2.jpg), [inspo3.jpg](design-refs/inspo3.jpg) | pendiente | — | UI spec amplía y aprueba vista de eventos, estados y uso de imágenes antes del frontend M2. | — |
| `G5` · aceptación M2 | M2-02, M2-03, M2-04 | [milestones](milestones.md), [core](specs/core-sdk.md), [roadmap](specs/future-roadmap.md), [MCP](specs/mcp-server.md) | pendiente | — | Ingesta reanuda sin duplicados; web/MCP muestran misma página, cursor y cobertura; hueco y valores complejos probados. | — |
| `G6` · diseño M3 | G5 | [roadmap](specs/future-roadmap.md), [web](specs/web-app.md), [UI](specs/ui-design.md), [inspo.jpg](design-refs/inspo.jpg), [inspo2.jpg](design-refs/inspo2.jpg), [inspo3.jpg](design-refs/inspo3.jpg) | pendiente | — | UI spec amplía y aprueba suscripciones, estados y uso de imágenes antes del frontend M3. | — |
| `G7` · aceptación M3 | M3-02, M3-03, M3-04 | [milestones](milestones.md), [core](specs/core-sdk.md), [roadmap](specs/future-roadmap.md) | pendiente | — | Transferencia recibida, invocación, evento e intento fallido detectados; webhook/Telegram entregan y reintentan con ID estable. | — |

## Tickets M1 · PoC pública

| ID · capacidad/superficie | Bloqueadores | Specs e imágenes obligatorias | Estado | Responsable | Aceptación | Evidencia |
|---|---|---|---|---|---|---|
| `M1-01` · consultar TTL/backend | G1 | [arquitectura](specs/architecture.md), [core § TTL](specs/core-sdk.md#ttl-y-extensión--m1), [web § TTL](specs/web-app.md#ttl-guard) | hecho | Codex · chat actual · `main` · 2026-12-02 22:18–22:26 CST | `checkContractTtl` y API anónima devuelven red, origen, ledger y WASM/instancia; fixtures de ledger inclusivo, siete días, SAC, TTL dispares y clave ausente; lectura real en ambas redes. | `npm test` 7/7, `typecheck`, `lint`, `build` pasaron. `node scripts/probe-ttl.mjs`: Testnet `CDLZ…CYSC` ledger 6049657, instancia viva hasta 8837665; Mainnet `CAS3…OWMA` ledger 65797163, viva hasta 68745049. `GET /api/ttl` sin login devolvió HTTP 200 en ambas redes (ledgers 6049671 y 65797176); ID inválido devolvió 400. Mainnet no aportó cadencia: días no estimados. |
| `M1-02` · consultar TTL/frontend | M1-01 | [web § TTL](specs/web-app.md#ttl-guard), [UI](specs/ui-design.md), [inspo.jpg](design-refs/inspo.jpg), [inspo2.jpg](design-refs/inspo2.jpg) | en curso | Codex · chat actual · `main` · 2026-12-02 22:26 CST | `/` consulta sin login, muestra dos ejemplos vivos, red/ledger y filas; invalida respuestas tardías; grabado etiquetado sin firma; teclado y 360 px verificados. | `/` consultó en navegador Opera dos contratos vivos Testnet (SAC XLM: ledger 6049747; Blend pool: ledger 6049749, WASM independiente). Entrada inválida conservada con error; cambio de entrada invalidó resultado; captura vencida etiquetada ledger 6049719, sin firma; 360 px sin scroll horizontal (ancho documento 345/345) y Tab recorrió ejemplos y Copy ID. Falta un segundo ejemplo **vivo en riesgo** según `specs/web-app.md`; no cerrar aún. |
| `M1-03` · cotizar/preparar TTL/backend | G2, M1-01 | [arquitectura](specs/architecture.md), [core § TTL](specs/core-sdk.md#ttl-y-extensión--m1), [web § Cavos](specs/web-app.md#renovación-con-cavos) | pendiente | — | Testnet devuelve `ExtendFootprintTTL` válida, claves elegibles, XDR sin firmar, objetivo/costes; `already_at_target`, máximo, cuenta real y datos insuficientes probados; Mainnet rechazada. | — |
| `M1-04` · mostrar cotización/frontend | M1-02, M1-03 | [web § Cavos](specs/web-app.md#renovación-con-cavos), [UI](specs/ui-design.md), [inspo.jpg](design-refs/inspo.jpg), [inspo2.jpg](design-refs/inspo2.jpg) | pendiente | — | Conecta Cavos, recotiza con cuenta real, muestra objetivo por entrada/costes/pagador; cambios invalidan cotización; explica `already_at_target`. | — |
| `M1-05` · enviar/confirmar TTL/backend | G2, M1-03 | [arquitectura § envío](specs/architecture.md#red-identidad-y-envío), [core § TTL](specs/core-sdk.md#ttl-y-extensión--m1), [web § Cavos](specs/web-app.md#renovación-con-cavos) | pendiente | — | Valida red/operación/cuenta/preparación; registra rechazo de patrocinio; consulta hash tras timeout; confirma y relee TTL antes/después; Mainnet y XDR alterado rechazados. | — |
| `M1-06` · renovar TTL/frontend | M1-04, M1-05 | [web § Cavos](specs/web-app.md#renovación-con-cavos), [UI](specs/ui-design.md), [inspo.jpg](design-refs/inspo.jpg), [inspo2.jpg](design-refs/inspo2.jpg) | pendiente | — | Confirma claves/coste/pagador, firma con Cavos, permite cancelar o aceptar aparte `Pay with test XLM`; muestra hash pendiente y TTL confirmado antes/después; conserva hash si falla relectura. | — |
| `M1-07` · depurar XDR/hash/backend | G1 | [arquitectura](specs/architecture.md), [core § depuración](specs/core-sdk.md#depuración--m1), [web § Debugger](specs/web-app.md#debugger) | pendiente | — | API/core informan simulación o hash con origen/ledger, auth, llamadas, footprint y métricas parciales; fixtures de éxito, HostError, auth, XDR inválido, operación no admitida, hash ausente y RPC caído. | — |
| `M1-08` · depurar XDR/hash/frontend | M1-07 | [web § Debugger](specs/web-app.md#debugger), [UI](specs/ui-design.md), [inspo3.jpg](design-refs/inspo3.jpg) | pendiente | — | `/debugger` acepta XDR/hash y ejemplo de fallo; separa histórico/simulación, muestra detalle y `Unavailable`, conserva entrada; teclado, zoom 200 % y contraste 4,5:1 verificados. | — |
| `M1-09` · consultar TTL/MCP | M1-01 | [MCP § herramientas](specs/mcp-server.md#herramientas-locales-de-m1), [core § TTL](specs/core-sdk.md#ttl-y-extensión--m1), [arquitectura](specs/architecture.md) | pendiente | — | Proceso `stdio` lista/ejecuta `check_contract_ttl`; `structuredContent` coincide con backend en fixture, `content` resume en inglés, stdout solo protocolo, validación/RPC caído distinguibles. | — |
| `M1-10` · depurar XDR/hash/MCP | M1-07, M1-09 | [MCP § herramientas](specs/mcp-server.md#herramientas-locales-de-m1), [core § depuración](specs/core-sdk.md#depuración--m1), [arquitectura](specs/architecture.md) | pendiente | — | Cliente MCP ejecuta `debug_soroban_xdr` para XDR/hash; salida coincide con backend y conserva origen/ledger; distingue XDR inválido, HostError y RPC caído. | — |

## Tickets M2 · eventos

| ID · capacidad/superficie | Bloqueadores | Specs e imágenes obligatorias | Estado | Responsable | Aceptación | Evidencia |
|---|---|---|---|---|---|---|
| `M2-01` · ingerir eventos/backend | G3 | [core § M2](specs/core-sdk.md#interfaces-extensibles--m2-y-m3), [roadmap § M2](specs/future-roadmap.md#m2--soroban-event-indexer--decoder), [arquitectura](specs/architecture.md) | pendiente | — | Registrar contrato ingiere dos páginas y reanuda desde cursor persistido sin duplicados; cobertura/hueco registrados; XDR/JSON conservan entero grande, bytes, clave no textual y parcialidad. | — |
| `M2-02` · consultar eventos/backend | M2-01 | [core § M2](specs/core-sdk.md#interfaces-extensibles--m2-y-m3), [roadmap § M2](specs/future-roadmap.md#m2--soroban-event-indexer--decoder), [arquitectura](specs/architecture.md) | pendiente | — | API `EventIndex.queryEvents` devuelve rango [inicio, fin), orden, cursor y cobertura; distingue página vacía cubierta de hueco sobre datos ingeridos. | — |
| `M2-03` · consultar eventos/frontend | G4, M2-02 | [roadmap § M2](specs/future-roadmap.md#m2--soroban-event-indexer--decoder), [web](specs/web-app.md), [UI](specs/ui-design.md), [inspo.jpg](design-refs/inspo.jpg), [inspo2.jpg](design-refs/inspo2.jpg), [inspo3.jpg](design-refs/inspo3.jpg) | pendiente | — | Consulta contrato/rango, pagina y ve eventos/cobertura/huecos; estados vacíos/parciales, teclado y móvil cumplen spec M2 aprobada. | — |
| `M2-04` · consultar eventos/MCP | M2-02, M2-03 | [MCP § M2](specs/mcp-server.md#aceptación-y-siguiente-herramienta), [core § M2](specs/core-sdk.md#interfaces-extensibles--m2-y-m3), [roadmap § M2](specs/future-roadmap.md#m2--soroban-event-indexer--decoder) | pendiente | — | `query_contract_events` lista/ejecuta; eventos, cursor y cobertura coinciden con backend/frontend en mismo intervalo y fixture. | — |

## Tickets M3 · watcher

| ID · capacidad/superficie | Bloqueadores | Specs e imágenes obligatorias | Estado | Responsable | Aceptación | Evidencia |
|---|---|---|---|---|---|---|
| `M3-01` · detectar actividad/backend | G5 | [core § M3](specs/core-sdk.md#interfaces-extensibles--m2-y-m3), [roadmap § M3](specs/future-roadmap.md#m3--wallet--transaction-watcher), [arquitectura](specs/architecture.md) | pendiente | — | Suscripción crea coincidencias/outbox persistidos con ID estable y reanuda; distingue origen, transferencia, invocación, evento e intento fallido con prueba de rol/resultado. | — |
| `M3-02` · avisar por webhook/backend | M3-01 | [core § M3](specs/core-sdk.md#interfaces-extensibles--m2-y-m3), [roadmap § M3](specs/future-roadmap.md#m3--wallet--transaction-watcher) | pendiente | — | Coincidencia llega a webhook con motivo/hash/ledger/ID; timeout y acuse perdido reintentan sin duplicar ni detener ingesta. | — |
| `M3-03` · avisar por Telegram/backend | M3-01, M3-02 | [core § M3](specs/core-sdk.md#interfaces-extensibles--m2-y-m3), [roadmap § M3](specs/future-roadmap.md#m3--wallet--transaction-watcher) | pendiente | — | Misma coincidencia llega a Telegram; fallo/reintento conserva ID; caída no detiene webhook ni ingesta. | — |
| `M3-04` · gestionar suscripción/frontend | G6, M3-01, M3-02, M3-03 | [roadmap § M3](specs/future-roadmap.md#m3--wallet--transaction-watcher), [web](specs/web-app.md), [UI](specs/ui-design.md), [inspo.jpg](design-refs/inspo.jpg), [inspo2.jpg](design-refs/inspo2.jpg), [inspo3.jpg](design-refs/inspo3.jpg) | pendiente | — | Registra red/dirección/destinos, muestra estado y motivo de avisos, errores/reintentos; teclado y móvil cumplen spec M3 aprobada. | — |

## Registro de movimientos

Añade una línea por cambio de estado o responsable, con hora `America/Costa_Rica`; conserva las anteriores.

| Fecha y hora | Fila | Movimiento | Agente/chat | Evidencia o motivo |
|---|---|---|---|---|
| 2026-12-02 | — | Ledger inicial creado | sesión de planificación | [Plan inicial](docs/implementation-plan.md); ninguna implementación ejecutada. |
| 2026-12-02 | — | Tickets reemplazados por puertas y capacidades por superficie; todos pendientes | sesión de revisión | Reglas del usuario; 8 puertas y 18 tickets con IDs únicos, dependencias existentes y sin ciclos; seis tickets frontend citan UI e imágenes. |
| 2026-12-02 22:08 CST | G0 | pendiente → hecho | usuario · chat actual | Aprobación explícita de las seis specs tras revisión; compatibilidad de red/Cavos queda para G2. |
| 2026-12-02 22:09 CST | G1 | pendiente → en curso | Codex · chat actual · `main` | G0 cerrado; iniciar estructura y comprobar herramientas. |
| 2026-12-02 22:18 CST | G1 | en curso → hecho | Codex · chat actual · `main` | Install, typecheck, lint, formato, build y test 1/1; versiones fijadas y entorno documentado. |
| 2026-12-02 22:18 CST | M1-01 | pendiente → en curso | Codex · chat actual · `main` | G1 cerrado; iniciar lectura TTL y API anónima. |
| 2026-12-02 22:26 CST | M1-01 | en curso → hecho | Codex · chat actual · `main` | Fixtures 7/7, HTTP 200 de ambas redes con ledger/TTL, entrada inválida 400. |
| 2026-12-02 22:26 CST | M1-02 | pendiente → en curso | Codex · chat actual · `main` | Backend M1-01 cerrado; implementar vista real según UI e imágenes inspeccionadas. |
