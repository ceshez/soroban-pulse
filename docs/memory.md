# Memoria de proyecto

## Decisiones duraderas

| Fecha | Decisión y motivo | Fuente |
|---|---|---|
| 2026-12-02 | Leer y simular en ambas redes; renovar en Testnet. Permite evaluar contratos reales y demostrar la firma con XLM de prueba. | [Arquitectura](../specs/architecture.md) |
| 2026-12-02 | Usar Cavos con patrocinio preferente y consentimiento separado para el pago. Permite completar la demo si el patrocinador rechaza la extensión. | [Web](../specs/web-app.md) |
| 2026-12-02 | Distinguir el resultado por hash de la simulación actual. Cada respuesta corresponde al estado de un ledger distinto en el tiempo. | [Core](../specs/core-sdk.md) |
| 2026-12-02 | Usar un agente del IDE con MCP local y explicaciones web deterministas. El jurado puede probar la web sin credenciales de IA. | [MCP](../specs/mcp-server.md) |
| 2026-12-02 | Abrir en Overview y etiquetar la captura grabada. El contrato vivo puede haber cambiado tras otra demostración. | [Diseño](../specs/ui-design.md) |
| 2026-12-02 | Incorporar el indexador y el watcher después de la PoC. El historial empieza en la ventana del proveedor y el watcher cubre participación directa y transferencias reconocidas, necesidades validadas con mentores. | [Roadmap](../specs/future-roadmap.md) |
| 2026-12-03 | La petición de producto amplía M1 con panel compacto, conexión Cavos/Kit, TTL de 30/90 días y cuatro tarjetas de Debugger alimentadas por core. M2 añade enriquecimiento WASM Spec y M3 watchlist separada de alertas. Es decisión de spec, no evidencia de implementación. | [Diseño funcional](../specs/design.md) · [Estado](../state.md) |

## Relevo

- **Fase:** M1. `UI-02` y `UI-01` cerrados en [state.md](../state.md) como cortes acotados de backend y frontend; no cierran los tickets de renovación ni el Debugger completo. `M1-02` sigue en curso.
- **Última comprobación:** dashboard en `/` y layout global compartido, TTL real en `/ttl`, XDR encode/decode/diff y simulación con auth enforce. `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build` y `npm test` (11/11) pasan. Opera mostró lectura TTL Testnet (ledger 6065666), fallo Auth/InvalidAction real (6072629), tarjetas Pulse a 1366 × 768 y móvil 360 px sin overflow global. La conversión XDR → JSON → XDR y la comparación de envelopes iguales se verificaron también desde `/xdr`. El modal Kit 2.8.0 lista Albedo/xBull/Varial (Freighter)/LOBSTR; no se conectó una cuenta. Cavos 0.7.0 espera `NEXT_PUBLIC_CAVOS_APP_ID` en `apps/web/.env.local`. `.env.example` documenta configuración sin secretos.
- **Decisión aplicada del usuario:** la referencia Stellar Lab define distribución/densidad; conservar componentes Pulse (píldoras, Check TTL negro con círculo blanco, tarjetas redondeadas, cifras grandes). Está fijado en [diseño](../specs/design.md), UI y skill local. Las rutas públicas antiguas de preview redirigen a la app.
- **Cuestión abierta:** `M1-02` necesita contrato Testnet vivo y en riesgo. `G2` requiere probar ExtendFootprintTTL, firma y patrocinio Cavos con app real; `G8` requiere cuatro firmas. Cotización/envío TTL, historial por hash, diagnóstico normalizado completo, MCP operativo y URL pública no se han entregado; las vistas lo indican. El SDK del Kit emite un aviso CSS `easy-in-out` al abrir el modal, sin impedir su uso observado.
- **Siguiente entrada:** leer [state.md](../state.md), retomar `M1-02` en `apps/web/app/ttl/page.tsx` con fixture vivo en riesgo y cerrar su aceptación. Después tomar `G2`; para ampliar Debugger, reutilizar `packages/core/src/debug.ts` y `/api/inspect` en `M1-07` antes del frontend `M1-08`. En este Windows usar `C:/Program Files/nodejs/npm.cmd` si el shim npm del usuario falla.
