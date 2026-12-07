# M1-18 · aceptación remota pendiente en clientes reales

Esta prueba usa el endpoint de solo lectura `https://soroban-pulse.vercel.app/api/mcp`. No firma, no envía transacciones ni consume XLM. Las interacciones con Cursor y Claude pueden consumir cuota de sus respectivos planes; por `AGENTS.md`, las ejecuta el usuario.

## Cursor

1. Abrir **Cursor → Settings → Tools & Integrations → MCP** y comprobar que `soroban-pulse-remote` figura como Connected con `check_contract_ttl` y `debug_soroban_xdr`. Si no aparece, configurar la URL remota desde `/mcp` de la web y recargar los servidores MCP.
2. Abrir un chat nuevo de Cursor y pegar el prompt de abajo. Permitir exclusivamente estas dos herramientas del servidor remoto. No usar `soroban-pulse-g9-fixture` para esta prueba.
3. Compartir las dos salidas estructuradas completas, versión de Cursor y estado Connected. Un resumen del asistente no basta para verificar los campos.

## Claude Desktop

1. Abrir **Claude Desktop** y comprobar que el servidor remoto de Pulse está conectado con ambas herramientas. Si la versión de Desktop no admite la URL Streamable HTTP, registrar la versión y el mensaje exacto; no sustituir esta prueba por Claude web.
2. Abrir un chat nuevo y pegar el mismo prompt. Permitir exclusivamente las herramientas remotas.
3. Compartir las dos salidas estructuradas completas y la versión de Desktop, sin tokens ni datos de cuenta.

```text
Use only the remote Soroban Pulse MCP server at https://soroban-pulse.vercel.app/api/mcp. Do not use the local soroban-pulse or soroban-pulse-g9-fixture servers. Execute exactly these two read-only calls and return each complete structuredContent object without omitting fields or reformatting numbers:

1. check_contract_ttl {"network":"testnet","contractId":"CAYPAQDKNWMHRATKU5DQ327VDHVRSIVK7UGVWT2A5SUZCUFTLUHXH2JA"}
2. debug_soroban_xdr {"network":"testnet","kind":"hash","value":"db8e873f5df827bd507c4a353e65ff78e5be814519d15c1162bdc2081c55fefe"}

Do not sign, submit, or switch networks. If either call fails, return the tool error object and client message exactly.
```

Esperado: ambas llamadas negocian mediante la URL remota y devuelven `isError` ausente; TTL incluye `network=testnet`, `observedLedger` y filas de instancia/WASM; Debugger conserva `origin=history`, red, ledger observado e informe histórico. Los ledgers y TTL son lecturas vivas que pueden cambiar; no comparar su valor numérico con la evidencia antigua. Si el hash ya salió de la ventana de retención, registrar `transaction_unavailable` y usar un hash Testnet confirmado y aún retenido antes de repetir la segunda llamada. Ejecutar un script de Node con `StreamableHTTPClientTransport` acredita el transporte remoto, pero no el uso de herramientas dentro de Cursor o Claude Desktop. No cerrar M1-18 hasta observar ambas llamadas en los dos clientes reales.
