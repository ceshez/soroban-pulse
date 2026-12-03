# Milestones de Soroban Pulse

| Hito y dependencia | Resultado demostrable | Evidencia de cierre |
|---|---|---|
| **M0 · Repo listo para agentes**. Punto de partida. | Una sesión nueva encuentra la fase, la spec apropiada, las skills y las fronteras entre hitos. | Validar las seis skills, enlaces y ejemplos. Seguir [recuperación de contexto](docs/commands.md) desde [AGENTS.md](AGENTS.md). |
| **M1 · PoC pública · 8 de diciembre de 2026**. Requiere M0 y aprobación de specs. | Un desarrollador consulta TTL en ambas redes, renueva en Testnet, entiende un XDR o hash y puede usar el mismo núcleo desde el IDE. | URL pública, dos ejemplos vivos y caso grabado, hash Testnet con lectura antes/después, debugger con éxito y fallo, cliente MCP local con resultados equivalentes sobre una entrada controlada. [Web](specs/web-app.md) · [Core](specs/core-sdk.md) · [MCP](specs/mcp-server.md) |
| **M2 · Soroban Event Indexer & Decoder**. Reutiliza el core de M1. | Web y MCP consultan los mismos eventos históricos de un contrato y muestran la cobertura efectiva. | Comparar páginas y cursores, decodificar enteros grandes, reanudar ingesta sin duplicados y exponer un hueco fuera de retención. [Roadmap](specs/future-roadmap.md) |
| **M3 · Wallet & Transaction Watcher**. Reutiliza transacciones de M1 y eventos de M2. | Un desarrollador vigila una dirección y recibe actividad por webhook y Telegram. | Probar transferencia entrante, origen, invocación directa y evento emitido; verificar fallo de transacción y entrega reintentada con ID estable. [Roadmap](specs/future-roadmap.md) |

Después de la revisión de las specs, el plan de implementación dividirá estos resultados en tickets. Cada entrada de `state.md` será un corte vertical pequeño e independientemente verificable, con dependencias por ID, trabajo de core/backend y frontend diferenciado, criterio de aceptación y evidencia.
