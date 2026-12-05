# M1-13 · riesgo crítico TTL · backend

Verificado el 2026-12-04, America/Costa_Rica. Esta etapa amplía el resultado público de `checkContractTtl` con horas estimadas y riesgo `Critical`; conserva el ledger de cada lectura, último ledger vivo inclusivo y conteos exactos.

La clasificación compara la estimación sin redondear: `Critical` hasta 24 horas inclusive; `At risk` hasta siete días inclusive; `Healthy` por encima de siete días. Días y horas comparten la misma cadencia observada. Si esta falta, se conservan ledgers y motivo de ausencia, sin inventar riesgo temporal. Cadencia ajena al ledger leído, no creciente o inválida no acredita una estimación.

## Evidencia registrada

- `packages/core/test/ttl.test.ts`: nueve pruebas TTL cubren último ledger vivo, límites inclusivos de uno/siete días por red, TTL WASM/instancia dispares, SAC, clave ausente, cadencia ausente/inválida y StrKey inválido antes del RPC.
- Al cierre del ticket: `npm test` 20/20 (suite conjunta de esa etapa), core build/typecheck/lint correctos. La suite posterior de integración fue repetida por el agente principal: 49/49 (35 core y 14 MCP). No se atribuyen a este corte las capacidades posteriores del Debugger o del transporte MCP.
- `GET /api/ttl` real: HTTP 200 Testnet, ledger **6081606**; HTTP 200 Mainnet, ledger **65829108**. Mainnet sin cadencia conserva estimación/riesgo no disponibles. Estos resultados constan en el registro de cierre de M1-13 en `state.md`.

## Reproducción

```powershell
node --import tsx --test packages/core/test/ttl.test.ts
npm run build -w @pulse/core
npm run typecheck -w @pulse/core
```

Las pruebas son controladas y reproducibles; las lecturas RPC descritas son observaciones históricas y sus ledgers no se presentan como el estado actual. La configuración RPC permanece fuera de Git. Este corte no implementa renovación, firma, patrocinio ni clientes IDE reales.
