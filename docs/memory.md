# Memoria de proyecto

## Decisiones duraderas

| Fecha | Decisión y motivo | Fuente |
|---|---|---|
| 2026-12-02 | Leer y simular en ambas redes; renovar en Testnet. Permite evaluar contratos reales y demostrar la firma con XLM de prueba. | [Arquitectura](../specs/architecture.md) |
| 2026-12-02 | Usar Cavos con patrocinio preferente y consentimiento separado para el pago. Permite completar la demo si el patrocinador rechaza la extensión. | [Web](../specs/web-app.md) |
| 2026-12-02 | Distinguir el resultado por hash de la simulación actual. Cada respuesta corresponde al estado de un ledger distinto en el tiempo. | [Core](../specs/core-sdk.md) |
| 2026-12-02 | Usar un agente del IDE con MCP local y explicaciones web deterministas. El jurado puede probar la web sin credenciales de IA. | [MCP](../specs/mcp-server.md) |
| 2026-12-02 | Abrir en TTL Guard y etiquetar la captura grabada. El contrato vivo puede haber cambiado tras otra demostración. | [Diseño](../specs/ui-design.md) |
| 2026-12-02 | Incorporar el indexador y el watcher después de la PoC. El historial empieza en la ventana del proveedor y el watcher cubre participación directa y transferencias reconocidas, necesidades validadas con mentores. | [Roadmap](../specs/future-roadmap.md) |

## Relevo

- **Fase:** M1. El usuario aprobó explícitamente las seis specs (`G0`) el 2026-12-02; `G1` y `M1-01` figuran `hecho` en [state.md](../state.md). `M1-02` está reservado en `main` y sigue `en curso`.
- **Última comprobación:** workspace npm TypeScript creado con core, Next.js y MCP; `npm install`, typecheck, lint, formato, build y `npm test` pasaron. `M1-01` devolvió TTL real por `scripts/probe-ttl.mjs` y HTTP 200 en Testnet (SAC XLM) y Mainnet (SAC XLM). El frontend de `/` consultó dos ejemplos vivos de Testnet en Opera, mostró instancia/WASM, rechazó ID inválido, invalidó el resultado al cambiar la entrada y mostró una captura etiquetada. En 360 px no hubo desplazamiento horizontal global (345/345) y Tab recorrió los controles. Evidencia detallada por fila en el ledger.
- **Cuestión abierta:** `M1-02` aún necesita un contrato Testnet **vivo y en riesgo** para el segundo ejemplo, conforme a [Web](../specs/web-app.md#ttl-guard). La captura vencida no sustituye ese ejemplo vivo. Mainnet devuelve TTL pero el proveedor ensayado no aportó cadencia para estimar días. `G2` todavía debe probar `ExtendFootprintTTL`, firma Cavos y patrocinio.
- **Siguiente entrada:** leer primero [state.md](../state.md), retomar `M1-02` desde `apps/web/app/page.tsx` y encontrar/verificar el contrato vivo en riesgo; cerrar el ticket solo con ese recorrido y repetir build/pruebas. Después tomar `G2` según dependencias.
