# Scope of Work post-hackathon

Los dos primeros hitos responden a necesidades validadas con mentores de Stellar. Dependen de las [interfaces del núcleo](core-sdk.md). El orden de demostración se recoge en [milestones](../milestones.md).

## M2 · Soroban Event Indexer & Decoder

**Resultado.** Al registrar un contrato de Testnet o Mainnet, el desarrollador puede consultar sus eventos desde la web y mediante `query_contract_events`. Ambas superficies consumen `EventIndex.queryEvents`.

- Importar desde el ledger más antiguo que conserve el proveedor hasta el último ledger cerrado y continuar la ingesta. Consultar eventos de contrato por red y emisor, paginar con el cursor del RPC y persistir evento y progreso de manera consistente. Deduplicar por red e ID de evento al reanudar.
- Guardar XDR original y representación JSON de topics y valor vía `EventDecoder`. La conversión genérica preserva precisión y claves complejas. Resolver la WASM Spec que corresponde al ejecutable del contrato en el ledger del evento para enriquecer nombres y tipos cuando exista; si falta o no coincide, conservar la decodificación genérica y marcar el enriquecimiento como no disponible.
- Filtrar por contrato, topics y rango de ledgers con inicio inclusivo y fin exclusivo. La consulta devuelve páginas en orden de ledger y orden original dentro del ledger. Informar primer ledger cubierto, último procesado e intervalos faltantes. Si el cursor quedó fuera de retención, registrar el hueco antes de continuar desde la ventana disponible. [Stellar RPC · getEvents](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getEvents)

**Aceptación.** Importar al menos dos páginas, interrumpir después de persistir una y reanudar sin duplicados. Comparar web y MCP sobre el mismo intervalo indexado. Verificar un entero superior al rango seguro de JS, un mapa con clave no textual y un valor parcialmente decodificable. Distinguir una página vacía cubierta de una consulta con huecos.

## M3 · Wallet & Transaction Watcher

**Resultado.** El desarrollador registra red, dirección y destinos de alerta. Un worker procesa actividad conforme el proveedor publica ledgers cerrados. Cada aviso identifica qué ocurrió y por qué coincide con la suscripción.

- La watchlist guarda contratos y wallets por red y propietario con una interfaz separada de la suscripción a alertas. Añadir una dirección no inicia vigilancia ni implica consentimiento de notificaciones.

- Para una wallet, reconocer cuenta de origen de transacción u operación y transferencias entrantes o salientes cuyo emisor, receptor y resultado estén respaldados por una operación o evento reconocido. Para contratos, reconocer invocaciones directas o eventos emitidos por la dirección vigilada. Registrar el rol observado y el hash.
- Leer páginas con `ActivitySource`, combinar transacciones con eventos de M2 y evaluar `WatchRule`. Una transacción fallida puede generar una alerta de intento con su motivo. La etiqueta de transferencia completada exige evidencia de éxito. [Stellar RPC · getTransactions](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransactions)
- Persistir coincidencias y entregas pendientes junto con el progreso de ingesta. Entregar mediante `AlertSink` por webhook y Telegram. Conservar ID estable por coincidencia, suscripción y destino. Reintentar fallos transitorios de cada destino independientemente. Un receptor puede deduplicar una entrega cuyo acuse se perdió.

**Aceptación.** Detectar una transferencia recibida por una wallet distinta de la cuenta de origen, un contrato invocado directamente y un evento emitido. Comprobar intento fallido, ambos canales, reanudación tras interrupción y reintento con el mismo ID. Una caída de Telegram permite que la ingesta y el webhook sigan avanzando.

## Capacidades posteriores

| Capacidad | Base que reutiliza | Resultado |
|---|---|---|
| Restauración y claves `Persistent` | Lectura de TTL e ingesta de claves conocidas | Incorporar restauración cotizada y seguimiento por clave además de WASM e instancia. |
| Renovación automática y avisos TTL | Cotización, autorización de gasto y entrega de alertas | Extender por umbral bajo una política explícita de pagador y enviar avisos. |
| CLI para CI/CD y Localnet | Core configurable por red | Ejecutar comprobaciones repetibles desde terminal y conectar una red local definida por el operador. |
| MCP remoto y construcción de XDR | Adaptadores de M1 y builder del core | Servir las consultas remotamente y exponer una herramienta `build_extend_ttl_tx` que devuelva XDR sin firmar. |
