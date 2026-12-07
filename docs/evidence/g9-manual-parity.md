# G9 · comparación final en clientes reales

Servidor adicional **soroban-pulse-g9-fixture**: datos sintéticos fijos, sin RPC externo, firmas ni envíos. No sustituye ni modifica el servidor real soroban-pulse. Herramientas compiladas de producción con proveedor de pruebas inyectado. Las redes de estas pruebas son etiquetas de fixtures, no observaciones vivas.

Preparación: `node scripts/setup-g9-clients.mjs` agrega la entrada por separado a `.cursor/mcp.json` y `%APPDATA%/Claude/claude_desktop_config.json`, preservando otras entradas y creando backup local. Después de verificar, `node scripts/setup-g9-clients.mjs --remove` elimina solo esa entrada; no restaura backups sobre cambios ajenos.

La entrada está configurada **solo en Cursor y Claude Desktop**. El catálogo MCP de este chat de Codex es independiente; pegar el prompt aquí puede devolver «namespace no conectado» aunque los JSON de esos dos clientes sean correctos. En Cursor, abrir el proyecto `puravida hackathon`, recargar sus servidores MCP y comprobar que el fixture figure como Connected. En Claude Desktop, cerrar y abrir la aplicación para recargar `claude_desktop_config.json` y verificar que el fixture aparezca antes de enviar el prompt. No usar un script de Node ni el servidor remoto para acreditar esta aceptación de clientes.

## Intervención del usuario

1. Recargar los servidores MCP en Cursor. Cerrar y abrir Claude Desktop para recargar su configuración.
2. En cada cliente, abrir un chat y pegar el prompt de abajo. Aprobar las herramientas de **soroban-pulse-g9-fixture**, no las del servidor real.
3. Compartir las salidas estructuradas completas de las cuatro llamadas (o permitir inspeccionar los resultados visibles). Los resúmenes del modelo no bastan para igualdad exacta. No hacen falta credenciales.

Coste: ninguna comisión Stellar ni llamadas RPC externas. La interacción con cada asistente puede consumir cuota de su plan. Por AGENTS.md, la ejecución manual corresponde al usuario.

```text
Usa exclusivamente el servidor MCP soroban-pulse-g9-fixture. Es un fixture local, no datos vivos. Ejecuta estas cuatro llamadas y devuelve cada structuredContent completo sin reformatear números ni omitir campos. No edites archivos, no uses otras herramientas ni redes externas:

1. check_contract_ttl {"network":"testnet","contractId":"CADQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQP5KR"}
2. check_contract_ttl {"network":"mainnet","contractId":"CADQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQP5KR"}
3. debug_soroban_xdr {"network":"testnet","kind":"hash","value":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}
4. debug_soroban_xdr {"network":"mainnet","kind":"hash","value":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}
```

Esperado TTL: observedLedger1000, instancia121961/Healthy; WASM observado1003, TTL18283/Critical; cadencia5segundos. Debug: `origin=history`, observedLedger99, success. Comparar el objeto completo con casos ttl/disparate y debug/history_success de [g9-parity.json](g9-parity.json); sus sha256 corresponden a JSON.stringify(expected). El resultado no acredita actividad real en esos ledgers.

## Verificación automática completada

`node scripts/verify-g9-parity.mjs`:16/16 comparaciones exactas (2redes ×4TTL +4Debug). Compila los handlers reales sin cambios a ESM, inyecta las mismas respuestas SDK y ejecuta MCP stdio en procesos separados. Restaura métodos/variables y elimina el módulo temporal. Comprueba negociación/listado, JSON estructurado completo y errores de protocolo. No modifica localhost3000 ni sesiones de wallets.

Los escenarios incluyen TTL dispar, SAC, entrada ausente y cadencia ausente; simulación éxito/error Auth; historial éxito/fallo. No equivale a ejecutar Cursor/Claude con datos fijos: esa evidencia sigue pendiente.
