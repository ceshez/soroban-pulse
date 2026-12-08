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

G9 y M1-18 siguen en curso. Siguiente paso: reiniciar los servidores locales para cargar el build nuevo, repetir los prompts de `g9-manual-parity.md` y `m1-18-manual-acceptance.md` en ambos clientes, y comparar los JSON completos. El segundo bloque de texto contiene la misma información que `structuredContent` y puede usarse para el cotejo. No sustituir esa aceptación por el smoke SDK.
