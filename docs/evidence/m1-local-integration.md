# Integración local de capacidades M1

Verificación final del 2026-12-05, America/Costa_Rica. Rama: `codex/poc-core-capabilities`. Es un avance verificado para revisión; **no cierra G3 ni acredita renovación/gasless o clientes IDE reales**.

- `npm test`: 72/72 (35 core + 37 MCP), repetido por verificación independiente. Incluye cliente oficial MCP por stdio, esquemas, paridad core, validación y errores sin fuga de configuración.
- `npm run build`, `npm run typecheck`, `npm run lint` y `npm run format:check`: pasan en todo el workspace.
- Preview compilada de Next: `http://localhost:3000`; páginas `/`, `/ttl`, `/debugger`, `/mcp`, `/events` y `/watchlist` respondieron HTTP200.
- `/api/ttl` sin login: HTTP200 Testnet ledger6091138, Healthy; HTTP200 Mainnet ledger65838639, sin estimación temporal cuando el RPC no ofrece cadencia.
- `/api/inspect`: HTTP200, origin=simulation, outcome=success, ledger6091138 y una llamada observada para el ejemplo público SAC name. Ningún envío.
- UI: ejemplos vivos, pegado TTL automático, semáforo, árbol de autorización separado de llamadas, diagnóstico determinista, footprint y recursos con ausencias; configuración MCP copiable. Referencias de ejecución y fixtures en las evidencias por ticket.
- M1-08: la revisión encontró y corrigió pérdida de acceso al historial tras una segunda resimulación fallida; regresión falló antes y pasó después. Zoom probado por CSS200% y reflujo equivalente, sin afirmar zoom nativo.
- Fase2 conserva interfaces tipadas y rutas informativas Scope of Work / Soon. No hay workers, indexador ni alertas operativas en esta etapa.

## Límites y siguiente prueba

G2 permanece bloqueada: Cavos de desarrollo está configurado y su modal abre, pero falta autenticación propia del usuario, activación, firma y patrocinio TTL comprobados por red. G9 conserva la aceptación de ambos tools en Claude Desktop/Cursor reales. La renovación y la PoC pública siguen pendientes en state.md. Los endpoints usados fueron públicos; credenciales, app IDs locales y cachés no se publican.

## Evidencia relacionada

[TTL automático](m1-16-ttl-auto.md) · [Debugger backend](m1-07-debugger.md) · [Debugger UI](m1-08-debugger-ui.md) · [MCP TTL](m1-09-mcp.md) · [MCP debug](m1-10-mcp.md) · [Setup MCP](m1-17-mcp-setup.md) · [Soon](m1-15-soon.md) · [Compatibilidad Cavos pendiente](g2-compatibility.md)

## Publicación por etapas

El usuario solicitó commits de progreso; la rama de revisión es `codex/poc-core-capabilities`, sin merge a main. Las etapas publicadas se comprueban por SHA remoto y se documentan en sus commits. Credenciales locales, cachés y capturas de ejecución permanecen fuera de Git; QA reproducible y evidencia estructurada se publican con cada etapa.

Para revisar la compilación local desde la raíz:

```powershell
npm run build
npm exec --workspace @pulse/web -- next start --port 3000
```

Configurar antes los RPC de ambas redes según `.env.example`; el login Cavos usa una app de desarrollo propia, sin publicar el ID local en las evidencias. No se requiere login para TTL ni simulación.
