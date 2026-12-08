# Guía de entrega · Soroban Pulse

## Enlaces

- Web: https://soroban-pulse.vercel.app
- Repositorio: https://github.com/ceshez/soroban-pulse
- Configuración MCP: https://soroban-pulse.vercel.app/mcp
- Endpoint MCP: https://soroban-pulse.vercel.app/api/mcp

## Recorrido demostrable

1. Abrir `/ttl` en Testnet y elegir Healthy contract. Mostrar TTL separado de instancia/WASM, ledger, tiempo estimado y riesgo. Repetir en Mainnet con un contrato de esa red.
2. Abrir Recorded expiry y señalar explícitamente que es un ejemplo grabado; no permite renovar.
3. En `/debugger`, usar el ejemplo de autorización. Mostrar diagnóstico, origen de simulación, auth, llamadas observadas, footprint y recursos disponibles. Los datos ausentes no se presentan como cero.
4. En `/xdr`, mostrar conversión e inspección del envelope.
5. En `/mcp`, copiar la URL para el cliente compatible o la configuración stdio. Las herramientas disponibles son `check_contract_ttl` y `debug_soroban_xdr`, ambas de solo lectura y con red explícita.

## Alcance que debe declararse

Consulta TTL, Debugger, XDR y MCP están implementados. La renovación TTL integrada sigue pendiente: Cavos rechazó el patrocinio `ExtendFootprintTTL` en Testnet. Una extensión pagada Varial se confirmó como diagnóstico y no acredita gasless. La aceptación integral M1 continúa abierta.

G9/M1-18 requieren todavía el cotejo completo en Cursor y Claude Desktop. Event Explorer y Watchlist & Alerts son Fase 2 y aparecen como Scope of Work / Soon. No afirmar que esos servicios están activos ni que la PoC cumple toda la matriz de aceptación.

La evidencia actual está en `state.md`, `docs/evidence/mcp-client-compatibility.md` y `docs/evidence/g2-cavos-dashboard-review.md`. Esta guía prepara la presentación; no registra una entrega al organizador ni sustituye sus requisitos de formulario o video.
