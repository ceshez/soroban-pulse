# Guía de entrega · Soroban Pulse

## Enlaces

- Web: https://soroban-pulse.vercel.app
- Repositorio: https://github.com/ceshez/soroban-pulse
- Configuración MCP: https://soroban-pulse.vercel.app/mcp
- Endpoint MCP: https://soroban-pulse.vercel.app/api/mcp

## Recorrido demostrable

1. Abrir `/ttl` en Testnet y elegir Healthy contract. Mostrar TTL separado de instancia/WASM, ledger, tiempo estimado y riesgo. Elegir At risk contract para mostrar el semáforo ámbar. Repetir en Mainnet con un contrato de esa red.
2. Abrir Recorded expiry y señalar explícitamente que es un ejemplo grabado; no permite renovar.
3. (Opcional, experimental, solo Testnet) En `/ttl` con red Testnet, conectar una wallet, elegir +30 o +90 días en Extend TTL, revisar coste en XLM y pagador, firmar y enviar. Releer el contrato y mostrar el TTL antes/después. Coste real en XLM de Testnet, pagado por la wallet del usuario; no usar Mainnet en la demo.
4. En `/debugger` (Testnet), usar los ejemplos de fallo: Insufficient balance, Sender account missing, Contract not deployed, Wrong argument type y Unknown function. Cada uno simula en vivo, explica el error con el mensaje real del host y marca la llamada exacta con FAILED HERE en el árbol de llamadas. Catálogo verificado con `scripts/probe-debug-failures.mjs` (docs/evidence/debug-failure-catalogue.json). Después, usar el ejemplo de autorización. Mostrar diagnóstico, origen de simulación, auth, llamadas observadas, footprint y recursos disponibles. Los datos ausentes no se presentan como cero.
5. En `/xdr`, mostrar conversión e inspección del envelope.
6. En `/mcp`, copiar la URL para el cliente compatible o la configuración stdio. Las herramientas disponibles son `check_contract_ttl` y `debug_soroban_xdr`, ambas de solo lectura y con red explícita. Mostrar una llamada desde Cursor o Claude Desktop.

Antes de grabar, releer el ejemplo At risk: si ya no aparece en ámbar, recrearlo con `node scripts/create-testnet-ttl-example.mjs --create` y actualizar `apps/web/app/ttl/ttl-examples.ts`.

## Alcance que debe declararse

Consulta TTL, Debugger, XDR y MCP (local y remoto) están implementados en Testnet y Mainnet y son de solo lectura. La renovación TTL con wallet (Stellar Wallets Kit, el usuario firma y paga) es experimental y se presenta solo en Testnet: se probó una extensión real (CDVE7W5…, liveUntil 6,628,429 → 7,699,465). Mainnet y la compatibilidad por proveedor (Freighter, LOBSTR, xBull, Albedo) no están verificadas; no afirmar que funcionan. Cavos se retiró del código el 2026-12-07 porque su relayer rechazó patrocinar `ExtendFootprintTTL`; la renovación sin coste para el usuario (Auto-Renew Relayer) sigue en el roadmap.

Event Explorer y Watchlist & Alerts son Fase 2 y aparecen como Scope of Work / Soon. No afirmar que esos servicios están activos.

La evidencia está en `state.md`, `docs/evidence/mcp-client-compatibility.md` y `docs/evidence/g2-cavos-dashboard-review.md`. Esta guía prepara la presentación; no registra una entrega al organizador ni sustituye sus requisitos de formulario o video.
