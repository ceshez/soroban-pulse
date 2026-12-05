# M1-16 · diagnóstico TTL automático · 2026-12-04

## Implementación

`apps/web/app/ttl/page.tsx` consulta automáticamente una entrada con forma de Contract ID tras 450 ms; core conserva la validación del checksum StrKey. Editar cancela el timer y aborta la consulta anterior, elimina el resultado y conserva la nueva entrada. `Check TTL`/Enter y los ejemplos cancelan el timer antes de consultar. Desmontar al cambiar red aborta la lectura y cancela el timer. Los resultados/errores/finalización de consultas abortadas no modifican estado.

Las tarjetas identifican `ContractData · Instance` y `ContractCode`, muestran `liveUntilLedgerSeq` mediante Last live ledger y los conteos exactos del core. La estimación usa horas hasta 168 horas y días por encima; no calcula tiempos ni clasifica riesgos en frontend. `Healthy` verde con ✓, `At risk` ámbar con ! y `Critical` rojo con ! proceden de core. SAC, ausencia de clave y falta de cadencia mantienen señal neutra con texto/motivo. Se conservan píldoras, flecha circular, segunda tarjeta gris y cifras grandes Pulse.

## Lecturas reales, sin login

- Testnet sano: pegado de `CAYPAQDKNWMHRATKU5DQ327VDHVRSIVK7UGVWT2A5SUZCUFTLUHXH2JA`, ledger 6084953, ambas claves Healthy, 94.6 días, `liveUntilLedgerSeq=7719567`.
- Testnet en riesgo: `CDVE7W5TOD323CMWTUR6RLUHONQDTZAECUDPPM6SZ2TCFKOPPRQR5ZMZ`, ledger 6084986; instancia At risk, 163.3 horas, 117576 ledgers, `liveUntilLedgerSeq=6202562`. WASM Not applicable por SAC. Lectura móvil posterior ledger 6085083, 117479 ledgers.
- Mainnet: pegado de `CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA`, ledger 65832584; instancia activa hasta 68745049, 2912465 ledgers. RPC sin cadencia: señal neutra Unavailable, tiempos — y motivo; WASM Not applicable. No se enviaron transacciones.

## Interacciones y visual

- Debounce: reemplazo de ID a los 200 ms produce una única petición al último ID; ninguna antes de 450 ms. Pegar y pulsar Enter produce una sola petición; elegir At-risk y repetir Check TTL producen una cada vez, sin duplicado diferido.
- Recorded expiry produce cero peticiones después de 800 ms, mantiene Recorded example/ledger y Recorded data cannot be renewed. No hay acciones de firma.
- Prueba controlada de navegador: respuesta Critical de 12 horas muestra `!Critical` rojo `rgb(161, 44, 48)`. No es una lectura real de red. Respuestas retrasadas tras cambiar entrada o Testnet → Mainnet no restauran tarjetas ni sustituyen la entrada.
- Entrada inválida conserva `bad-id` con error público de validación.
- 1366 × 768: `scrollY=0`, resumen e inicio de ambas tarjetas visibles, tarjetas desde y=463; ancho documento/client 1351/1351. Capturas inspeccionadas visualmente.
- 360 × 800: ancho documento/client 345/345, controles utilizables sin overflow global; Tab llega a Check TTL, Shift+Tab vuelve al campo y Enter repite lectura.

Capturas: `output/playwright/m1-16-healthy-desktop.png`, `m1-16-risk-desktop.png`, `m1-16-mainnet.png`, `m1-16-critical-fixture.png`, `m1-16-mobile.png`.

## Reproducción y checks

```powershell
New-Item -ItemType Directory -Force output/playwright | Out-Null
npm run typecheck -w @pulse/web
npx eslint apps/web/app/ttl/page.tsx apps/web/app/ttl/ttl-examples.ts
npx prettier --check apps/web/app/ttl/page.tsx apps/web/app/ttl/ttl.module.css
npx --offline --package @playwright/cli playwright-cli -s=ttl2 open http://localhost:3000/ttl --headed
npx --offline --package @playwright/cli playwright-cli -s=ttl2 resize 1366 768
npx --offline --package @playwright/cli playwright-cli -s=ttl2 run-code --filename=scripts/verify-ttl-ui-auto.mjs
npx --offline --package @playwright/cli playwright-cli -s=ttl2 run-code --filename=scripts/verify-ttl-ui-invalidation.mjs
npx --offline --package @playwright/cli playwright-cli -s=ttl2 run-code --filename=scripts/verify-ttl-ui-networks.mjs
```

Los tres probes y los checks de TypeScript/lint/formato pasaron. El segundo probe termina en Mainnet; el tercero comienza en Mainnet y devuelve Testnet. El probe de Critical usa interceptación local exclusiva del navegador y la retira al terminar. Los fixtures vivos pueden cambiar de riesgo según ledger y cadencia: siempre se verifica el resultado actual del core.
