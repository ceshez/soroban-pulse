# M1-02 · lectura TTL frontend · 2026-12-04

## Implementación

`apps/web/app/ttl/page.tsx` ofrece ejemplos vivos saludable y en riesgo, además del grabado separado. `ttl-examples.ts` contiene referencias públicas; cada selección consulta el RPC actual. Los enlaces `/ttl?network=testnet&example=healthy` y `/ttl?network=testnet&example=at-risk` permiten repetir el recorrido. El ejemplo en riesgo procede de [esta creación Testnet confirmada](testnet-ttl-example.json).

## Recorrido observado en navegador IAB

- Sin login, seleccionar `Healthy contract · live`: contrato `CAYPAQDKNWMHRATKU5DQ327VDHVRSIVK7UGVWT2A5SUZCUFTLUHXH2JA`, ledger 6081634, WASM e instancia `Healthy`, 94.8 días, `liveUntilLedgerSeq=7719567` en ambas filas.
- Desde el campo, Tab → Check TTL → Healthy → At-risk; Enter consulta el contrato `CDVE7W5TOD323CMWTUR6RLUHONQDTZAECUDPPM6SZ2TCFKOPPRQR5ZMZ`, ledger 6081641. Instancia `At risk`, 120921 ledgers, `liveUntilLedgerSeq=6202562`; WASM `Not applicable` porque es SAC. La selección no reproduce una captura.
- Cambiar el campo a `invalid-contract` elimina inmediatamente las tarjetas. Enter conserva el texto y muestra `Enter a valid Stellar contract ID beginning with C.`. Iniciar otra lectura y reemplazar el campo por `replacement-input` mantiene el estado vacío, sin repoblar el resultado anterior.
- `Recorded expiry` muestra `Recorded example · 2026-12-02`, Testnet y ledger 6049719, con `Recorded data cannot be renewed.` y sin acciones de firma.
- A 1366 × 768, sin desplazamiento manual: resumen en y=411, tarjetas desde y=463 hasta y=761.19; `scrollY=0`, ancho documento/client 1351/1351. Campo, resumen y tarjetas visibles; identidad Pulse conservada.
- A 360 × 800: ancho documento/client 345/345, sin overflow global; controles utilizables. Grabado y lectura viva en riesgo verificados. La lectura viva móvil observó ledger 6081645 y 120917 ledgers restantes.

## Verificación de código

```powershell
npm run typecheck -w @pulse/web
npx eslint apps/web/app/ttl/page.tsx apps/web/app/ttl/ttl-examples.ts
```

Ambos pasaron. La firma/extensión y el pegado automático/semáforo completo pertenecen a sus tickets posteriores; esta comprobación acredita lectura real y ejemplos del ticket M1-02.
