# M1-14 · contratos públicos de Fase 2 · backend

Verificado el 2026-12-04, America/Costa_Rica. Esta etapa exporta únicamente contratos TypeScript de eventos y vigilancia; importar core no arranca workers, indexadores, persistencia ni canales de alertas.

## Contrato entregado

- Eventos: `EventDecoder`, `ContractSpecResolver` y `EventIndex`, con identidad histórica red/contrato/ledger, ScVal serializable, XDR original, resolución de spec disponible/ausente, cursor opaco y cobertura con huecos. Enteros grandes se conservan como cadenas, bytes como base64 y mapas como pares tipados.
- Vigilancia: `WatchlistStore`, `TtlWatchSource`, `ActivitySource`, `WatchRule` y `AlertSink`; separar guardar direcciones, observar TTL de contratos y reconocer actividad/fallos. Una wallet no tiene TTL propio. Alertas TTL no requieren hash; los fallos sí conservan hash/resultado/rol/evidencia.
- Destinos Webhook/Telegram/Discord como referencias opacas, sin tokens ni URLs secretas en el resultado público. IDs estables para coincidencias, episodios y reintentos.
- Ejemplos consumidores compilables en `packages/core/examples/phase2-contracts.ts`; `tsconfig.contracts.json` integra su comprobación en el typecheck de core.

## Evidencia y reproducción

```powershell
node --import tsx --test packages/core/test/phase2-contracts.test.ts
npm run typecheck -w @pulse/core
npm run build -w @pulse/core
```

Las seis pruebas nuevas serializan sin pérdida enteros/mapas/XDR/cursor/cobertura, TTL sin hash y fallos con hash; ejercitan tres destinos, spec disponible/ausente y separación de contratos/wallets. Incluyen comprobación de tipo que rechaza una wallet como objetivo TTL. El build de `events.ts` y `watch.ts` contiene solo `export {}` y el mapa de fuentes: ningún servicio activo.

Al cierre original: suite conjunta 20/20, core typecheck/lint correctos. Integración posterior repetida por el agente principal: 49/49 (35 core y 14 MCP). Las cifras incluyen otros tickets y no convierten esta preparación en servicios M2/M3 operativos. El frontend informativo se entrega por M1-15; renovación, firmas/gasless y aceptación real Claude Desktop/Cursor siguen siendo capacidades pendientes separadas.
