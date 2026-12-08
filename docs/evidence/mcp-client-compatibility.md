# Compatibilidad MCP con clientes · 2026-12-07

## Hallazgo observado

El usuario autorizó expresamente al agente a ejecutar pruebas que consumen cuota en Cursor y Claude Desktop como excepción al protocolo manual de AGENTS.md.

Claude Desktop 18.35363.2 abrió el fixture configurado y respondió con resultados de ambas herramientas en ambas redes. Chat de prueba: `ecd4a875-332c-49b5-a85c-600e28edd36f`. Su respuesta indicó que solo recibía texto y no podía devolver `structuredContent`; mostró TTL ledger 1000, WASM ledger 1003 y Debug histórico ledger 99. Esta observación no basta para afirmar paridad exacta: los resultados completos aún deben cotejarse.

## Corrección

Las respuestas exitosas de TTL y Debugger conservan `structuredContent` y el resumen inglés, y añaden un segundo bloque `content` con el mismo JSON completo. Así el cliente que solo entregue texto al modelo también recibe todos los campos, números, árboles, XDR y motivos de ausencia. Los errores mantienen el JSON saneado existente. La corrección se comparte entre stdio y Streamable HTTP.

Las pruebas de TTL verifican igualdad del JSON de texto con el backend en todos sus escenarios de ambas redes. Las de Debugger lo comparan con el informe estructurado, incluidos datos parciales e historial. La prueba HTTP confirma que el transporte preserva el mismo contenido.

## Evidencia y límites

- Suite: 35 pruebas core y 39 MCP pasaron, incluidas las nuevas comprobaciones de compatibilidad. Lint pasó.
- Build y typecheck pasaron. El primer format:check detectó finales CRLF del checkout Windows; se normalizaron con Prettier y el check completo pasó, sin cambios semánticos adicionales.
- Paridad previa a la corrección: `node scripts/verify-g9-parity.mjs` completó 16/16 el 2026-12-07; el primer intento falló por permisos de esbuild y el reintento autorizado fuera del sandbox pasó. `g9-parity.json` registra que no es una ejecución IDE.
- Endpoint público antes de desplegar esta corrección: `node apps/mcp-server/test/hosted-smoke.mjs https://soroban-pulse.vercel.app/api/mcp` pasó con TTL Testnet ledger 6134433, Mainnet 65880984 y Debugger por hash Testnet.
- El control de aplicaciones falló al abrir Cursor con `unknown or expired node_repl continuation`. No se obtuvo evidencia nueva de Cursor ni se comprobó todavía la corrección dentro de ambos clientes.
- Publicación verificada: `adae0d1b54e53ae05e3a21f1157512f72fb00394` coincide con `origin/main`; Vercel reportó `success`. El smoke público actualizado pasó con TTL Testnet ledger 6134906, Mainnet 65881434 y Debugger por hash Testnet, incluida igualdad del JSON de texto con `structuredContent` en las tres respuestas.
- Reintento del cliente: se reinició Claude Desktop desde Archivo → Salir y se volvió a abrir. El control bloqueó dos intentos de enviar el nuevo prompt con `user input was detected in this window`; no se envió ni se registró resultado nuevo. La ventana de Cursor no estaba abierta. Se conserva la aceptación pendiente.

## Claude Desktop · fixture G9 completado · 2026-12-07

El usuario ejecutó en Claude Desktop el prompt de `g9-manual-parity.md` con `soroban-pulse-g9-fixture` y compartió las cuatro respuestas completas. Las dos respuestas TTL (testnet/mainnet), serializadas con `JSON.stringify`, coinciden en sha256 con los casos `ttl/disparate` de `g9-parity.json`. Las dos de Debug conservan `origin=history`, `observedLedger=99`, `outcome=success`, `recordedStatus=SUCCESS`, árbol auth/llamadas, footprint y recursos, y el entero `9007199254740993` como texto, igual que el informe del fixture. Claude Desktop no indicó si el JSON vino de `structuredContent` o del bloque de texto; ambos son idénticos por diseño.

Antes, el servidor fixture se lanzó con el cliente MCP oficial por stdio con la misma ruta que usan los clientes: `structuredContent` y bloque de texto coinciden en sha256 con los cuatro casos esperados. Causas probables de que el usuario no viera el fixture: Claude Desktop recarga la configuración solo al salir desde la bandeja y el servidor debe estar activado en el chat; Cursor solo carga `.cursor/mcp.json` con la carpeta del proyecto abierta, deja desactivados los servidores nuevos del proyecto y llama herramientas solo en modo Agent.

## Cursor · MCP remoto M1-18 completado · 2026-12-07

El usuario ejecutó en Cursor el prompt de `m1-18-manual-acceptance.md`. Cursor resolvió el servidor como `user-soroban-pulse`, configurado con la URL remota `https://soroban-pulse.vercel.app/api/mcp` (no el fixture ni stdio local). Ambas llamadas respondieron sin `isError`:

- `check_contract_ttl` Testnet `CAYPAQ…H2JA`: `network=testnet`, `observedLedger=6136287`, estado Healthy (~91,6 días), con filas de instancia y WASM.
- `debug_soroban_xdr` hash `db8e873f…fefe`: `origin=history`, `network=testnet`, ledger 6081603, `outcome=success`.

## Claude Desktop · MCP remoto M1-18 completado · 2026-12-07

El usuario ejecutó el prompt remoto en Claude Desktop. Las llamadas pasaron por el conector claude.ai de Soroban Pulse (no por `soroban-pulse` stdio ni por el fixture); el cliente no muestra la URL del conector, configurado por el usuario con `https://soroban-pulse.vercel.app/api/mcp`. Ambas respuestas sin `isError`:

- `check_contract_ttl` Testnet `CAYPAQ…H2JA`: `observedLedger=6136406`, instancia y WASM `liveUntilLedgerSeq=7719567`, Healthy (91,6 días).
- `debug_soroban_xdr` hash `db8e873f…fefe`: `origin=history`, ledger 6081603, `outcome=success`, `recordedStatus=SUCCESS`, árbol de llamadas `init_asset`, footprint de 48 bytes y recursos.

Con Cursor y Claude Desktop, M1-18 queda aceptado.

## Cursor · fixture G9 no cargado · 2026-12-07

Cursor solo expuso `user-soroban-pulse` (config global); `soroban-pulse-g9-fixture` del `.cursor/mcp.json` del proyecto no se cargó. Se intentó añadirlo a `~/.cursor/mcp.json`, pero la entrada tenía un escape inválido y se restauró la configuración original. El fixture del proyecto se activó desde **Customize → MCP**, la ruta de esta versión de Cursor (marca Grok Build), y quedó Connected con 2 herramientas.

## Cursor · fixture G9 completado · 2026-12-07

Cursor ejecutó las cuatro llamadas del prompt `g9-manual-parity.md` con `soroban-pulse-g9-fixture`:

- TTL testnet y mainnet, con `JSON.stringify`, coinciden en sha256 con `ttl/disparate` de `g9-parity.json` (`97c24c33…eea5` y `a4f8ea7e…cefe`).
- Debug testnet y mainnet: `origin=history`, `observedLedger=99`, `outcome=success`, `recordedStatus=SUCCESS`, dos autorizaciones firmadas, árbol `run → nested`, footprint de 84 bytes y el entero `9007199254740993` como texto. Igual por contenido que en Claude Desktop y en el fixture.

G9 queda aceptado en Claude Desktop y Cursor.

G9 y M1-18 siguen en curso. Siguiente paso: reiniciar los servidores locales para cargar el build nuevo, repetir los prompts de `g9-manual-parity.md` y `m1-18-manual-acceptance.md` en ambos clientes, y comparar los JSON completos. El segundo bloque de texto contiene la misma información que `structuredContent` y puede usarse para el cotejo. No sustituir esa aceptación por el smoke SDK.
