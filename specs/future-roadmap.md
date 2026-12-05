# Scope of Work post-hackathon

Los dos primeros hitos responden a necesidades validadas con mentores de Stellar. Dependen de las [interfaces del núcleo](core-sdk.md). El orden de demostración se recoge en [milestones](../milestones.md).

## Frontera de fases

Fase 1 / M1 entrega TTL & Rent Guard, Simulation Debugger, MCP local y Cavos Embedded + Gasless con Stellar Wallets Kit secundario en Testnet/Mainnet. Fase 2 post-hackathon contiene las dos capacidades siguientes: **Watchlist & Alerts** (M3) y **Event Explorer** (M2). La numeración M2 → M3 conserva la dependencia del watcher con eventos; ambas pertenecen a la misma Fase 2.

Antes de cerrar M1, `M1-14` exporta y comprueba las interfaces de `events`/`watch` en `packages/core`, sin servicios persistentes, y `M1-15` publica `/watchlist` y `/events` en el sidebar con badge `Scope of Work / Soon`. No se exige que sus workers funcionen durante la PoC. [Cobertura por tickets](../state.md#cobertura-de-las-seis-capacidades)

## M2 · Soroban Event Indexer & Decoder

**Resultado · Event Explorer.** Al registrar un contrato de Testnet o Mainnet, el desarrollador puede consultar sus eventos desde la web, una API HTTP abierta y `query_contract_events`. Las tres superficies consumen `EventIndex.queryEvents`; consulta y decodificación sin muros de pago, wallet ni login obligatorio. Límites de uso, esquema, ejemplo de petición y errores se documentan públicamente.

- Importar mediante `getEvents` desde el ledger más antiguo que conserve el proveedor hasta el último ledger cerrado y continuar la ingesta. Consultar eventos de contrato por red y emisor, paginar con el cursor del RPC y persistir evento y progreso de manera consistente. Deduplicar por red e ID de evento al reanudar.
- Guardar XDR original y representación JSON de topics y valor ScVal vía `EventDecoder`. La conversión genérica preserva precisión y claves complejas. Resolver la WASM Spec que corresponde al ejecutable del contrato en el ledger del evento para enriquecer nombres y tipos cuando exista; si falta o no coincide, conservar la decodificación genérica y marcar el enriquecimiento como no disponible.
- Filtrar por contrato, topics y rango de ledgers con inicio inclusivo y fin exclusivo. La consulta devuelve páginas en orden de ledger y orden original dentro del ledger. Informar primer ledger cubierto, último procesado e intervalos faltantes. Si el cursor quedó fuera de retención, registrar el hueco antes de continuar desde la ventana disponible. [Stellar RPC · getEvents](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getEvents)

**Aceptación.** Importar al menos dos páginas, interrumpir después de persistir una y reanudar sin duplicados. Comparar web, API pública sin credenciales/pago y MCP sobre el mismo intervalo indexado. Verificar ScVal con spec presente/ausente, un entero superior al rango seguro de JS, un mapa con clave no textual y un valor parcialmente decodificable. Distinguir una página vacía cubierta de una consulta con huecos.

## M3 · Wallet & Transaction Watcher

**Resultado · Watchlist & Alerts.** El desarrollador guarda Contract IDs y wallets por usuario/red y activa vigilancia TTL y fallos de transacciones con destinos Webhook, Telegram o Discord. Un worker sondea TTL de contratos y procesa actividad en segundo plano aunque la web esté cerrada. Cada aviso identifica qué ocurrió y por qué coincide con la suscripción.

- La watchlist guarda contratos y wallets por red y propietario con una interfaz separada de la suscripción a alertas. Añadir una dirección no inicia vigilancia ni implica consentimiento de notificaciones.
- El worker de TTL usa `TtlWatchSource` y las reglas `At risk`/`Critical` de M1 para WASM e instancia. Guarda última observación, umbral y episodio; reinicio o sondeo repetido no duplica la alerta. Recuperación y nueva caída abren un episodio nuevo. Una wallet solo activa reglas de actividad/fallos, no tiene TTL propio. Errores RPC y ausencia de cadencia son estados de vigilancia, no expiraciones inventadas.

- Para una wallet, reconocer cuenta de origen de transacción u operación y transferencias entrantes o salientes cuyo emisor, receptor y resultado estén respaldados por una operación o evento reconocido. Para contratos, reconocer invocaciones directas o eventos emitidos por la dirección vigilada. Registrar el rol observado y el hash.
- Leer páginas con `ActivitySource`, combinar transacciones con eventos de M2 y evaluar `WatchRule`. Una transacción fallida puede generar una alerta de intento con su motivo. La etiqueta de transferencia completada exige evidencia de éxito. [Stellar RPC · getTransactions](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransactions)
- Persistir coincidencias y entregas pendientes junto con el progreso de ingesta. Entregar mediante `AlertSink` por Webhook, Telegram y Discord. Conservar ID estable por coincidencia, suscripción y destino. Los avisos de fallo incluyen hash/motivo; los TTL incluyen clave/umbral/ledger/expiración sin exigir hash. Reintentar fallos transitorios de cada destino independientemente. Un receptor puede deduplicar una entrega cuyo acuse se perdió. Credenciales de canales permanecen en el adaptador servidor y se aísla la watchlist por propietario.

**Aceptación.** Guardar/listar/eliminar contratos y wallets de dos propietarios con aislamiento. Sin navegador abierto, cruzar umbrales TTL de WASM/instancia y detectar un fallo de transacción, además de transferencia recibida por wallet no origen, invocación directa y evento emitido. Comprobar los tres canales, reanudación, reintento con el mismo ID y ausencia de duplicados al repetir sondeo. Recuperación/nueva caída genera nuevo episodio. Una caída de Discord o Telegram permite avanzar a otros destinos, ingesta y sondeo TTL.

## Capacidades posteriores

| Capacidad | Base que reutiliza | Resultado |
|---|---|---|
| Restauración y claves `Persistent` | Lectura de TTL e ingesta de claves conocidas | Incorporar restauración cotizada y seguimiento por clave además de WASM e instancia. |
| Renovación automática | Cotización, autorización de gasto y alertas TTL de M3 | Extender por umbral bajo una política explícita de pagador. Las alertas TTL ya pertenecen a Fase 2/M3. |
| CLI para CI/CD y Localnet | Core configurable por red | Ejecutar comprobaciones repetibles desde terminal y conectar una red local definida por el operador. |
| MCP remoto y construcción de XDR | Adaptadores de M1 y builder del core | Servir las consultas remotamente y exponer una herramienta `build_extend_ttl_tx` que devuelva XDR sin firmar. |
