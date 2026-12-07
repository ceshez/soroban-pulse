# Arquitectura · Soroban Pulse

## PoC · M1

El mismo contrato o envelope y la misma respuesta RPC deben producir el mismo diagnóstico en la web pública y en el IDE. El punto de variación es la interfaz de usuario. La interpretación vive en [core](core-sdk.md).

## División de capacidades · 2026-12-04

Esta petición actualiza el alcance aprobado anteriormente: Fase 1 corresponde a M1 y debe funcionar en Testnet/Mainnet; Fase 2 agrupa M2 y M3 post-hackathon. La renovación deja de estar limitada por spec a Testnet. Esto define requisitos pendientes, no acredita compatibilidad ni cambia la evidencia histórica de tickets cerrados.

| Fase | Capacidad diferencial | Entrega |
|---|---|---|
| 1 · PoC | `TTL & Rent Guard` | Contract ID → TTL automático de `ContractCode` y `ContractData` Instance, salud y tiempo restante, coste XLM y extensión directa `ExtendFootprintTTLOp`. |
| 1 · PoC | `Simulation Debugger` | Errores humanos accionables, árbol de auth y llamadas entre contratos con evidencia de firmas presentes/faltantes. |
| 1 · PoC | IA / IDE | Las mismas consultas TTL y depuración XDR/hash por MCP estándar local para Claude Desktop y Cursor. |
| 1 · PoC | Cavos Embedded + Gasless / Stellar Wallets Kit | Google/email, cuenta nativa sin seed phrase y extensión patrocinada sin XLM del usuario; wallets tradicionales como vía secundaria. |
| 2 · Scope of Work | `Watchlist & Alerts` · M3 | Contratos/wallets persistidos por usuario, vigilancia TTL y fallos en segundo plano; Webhook, Telegram y Discord. |
| 2 · Scope of Work | `Event Explorer` · M2 | Ingesta `getEvents`, ScVal → JSON con WASM Spec, interfaz y API pública sin muro de pago. |

M1 incluye únicamente los contratos públicos de Fase 2 en `packages/core` y sus rutas informativas en el sidebar con badge exacto `Scope of Work / Soon`. Workers, persistencia, canales e indexador operativos se entregan después. [Trazabilidad y cierre](../state.md#cobertura-de-las-seis-capacidades) · [Roadmap](future-roadmap.md)

## Unidades y dependencias

| Unidad | Responsabilidad y dependencias |
|---|---|
| `packages/core` | TypeScript y `@stellar/stellar-sdk`. Cliente RPC inyectable por red, lectura del ledger, construcción de transacciones sin firmar y transformación de XDR a resultados serializables. |
| `apps/web` | Next.js y Tailwind. La capa de servidor selecciona el RPC según la red y llama al core. El cliente presenta los resultados y conecta Cavos o Stellar Wallets Kit para firmar una renovación. |
| `apps/mcp-server` | Proceso Node con `@modelcontextprotocol/sdk`, local por `stdio` o remoto por Streamable HTTP. Valida la entrada, llama al core y devuelve contenido estructurado y un resumen en inglés. |
| IDE | El agente del usuario interpreta los datos recibidos por MCP. Las explicaciones que muestra la web proceden de reglas del core. |

## Red, identidad y envío

- El identificador público de red es `testnet` o `mainnet`. El entorno del servidor configura un endpoint RPC por red. El core usa la passphrase correspondiente. El cliente envía el identificador de red y todos los resultados lo devuelven.
- Consultar o simular requiere acceso al RPC, sin login ni saldo del usuario. Una consulta anónima puede cotizar con una cuenta pública configurada por red. La cotización definitiva se calcula para la cuenta conectada.
- Para renovar, el servidor web prepara en la red seleccionada una sola operación sobre las claves mostradas y el plazo de 30/90 días. El cliente obtiene el consentimiento; Cavos o una wallet de Stellar Wallets Kit firma. La ruta de envío verifica passphrase, red, operación, cuenta, plazo y correspondencia con la preparación antes de enviar o solicitar patrocinio. Mainnet requiere confirmación explícita de red, coste XLM y pagador; no hay cambio automático de red ni envíos desde ejemplos grabados.
- Cavos autentica por Google/email y genera o recupera una cuenta nativa Stellar sin pedir seed phrase. `G2` debe comprobar cuenta nueva utilizable sin financiación del usuario, reservas/activación cuando apliquen y cobertura patrocinada del coste total de la extensión (inclusión y recursos/renta). Una dirección calculada aún no prueba una cuenta activa. El patrocinio se confirma por preparación, nunca por conectar; el fallback con XLM exige consentimiento separado y no sustituye la aceptación gasless.
- Si el relayer usa fee-bump, validar el envelope interior contra la preparación y verificar pagador, red y límites del exterior; permitir solo la envoltura patrocinada esperada, sin modificar claves, operación o plazo. Core prepara sin custodiar claves; el adaptador gestiona la firma y patrocinio.
- El hash identifica un envío pendiente. Consultar su resultado antes de reintentar ante un timeout. La evidencia de éxito requiere transacción confirmada y relectura del estado afectado.

Referencia técnica revisada el 2026-12-04: el [README de Cavos](https://github.com/cavos-labs/kit#quickstart--stellar) describe cuenta Stellar nativa, autenticación Google/email y relayer con patrocinio fee-bump/reservas. Esto no demuestra compatibilidad de `ExtendFootprintTTLOp` ni de la versión 0.7.0 fijada en Pulse; ambas se comprueban en `G2` por red antes de afirmar el recorrido gasless.

## Extensión posterior

Fase 2: M2 añade ingesta, almacenamiento persistente y consultas desde web, API abierta y MCP. M3 añade watchlist por propietario, sondeo TTL, suscripciones de fallos/actividad y entregas por Webhook, Telegram y Discord. Las interfaces se exportan y verifican en M1 (`M1-14`); los adaptadores posteriores gestionan workers, cursores, almacenamiento y credenciales de canales. Ningún worker se ejecuta al importar core. El CLI futuro consumirá el mismo núcleo. [Contratos de extensión](core-sdk.md) · [Dependencias y aceptación](future-roadmap.md)
