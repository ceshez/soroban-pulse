---
name: pulse-mcp
description: Revisa o implementa las herramientas MCP locales de Soroban Pulse y verifica que sus entradas y resultados coincidan con el contrato del core.
---

# pulse-mcp

Consulta [MCP Server](../../../specs/mcp-server.md) y [Core SDK](../../../specs/core-sdk.md). Identifica la herramienta y el hito. Usa el mismo resultado RPC controlado en el adaptador MCP y en el consumidor web.

Verifica red explícita, discriminación hash/XDR, errores de herramienta, informe válido de simulación fallida y datos opcionales. Compara el contenido estructurado, origen y ledger. El resumen textual debe ser legible en inglés.

Sobre un servidor construido, inicia el proceso con la configuración documentada, lista las herramientas e invoca la solicitada. Comprueba que stdout es válido para stdio y que los diagnósticos del proceso salen por stderr. En fase documental revisa el contrato e indica qué prueba en ejecución sigue pendiente.
