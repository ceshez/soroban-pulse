# Herramientas

## Para desarrollar en este repositorio

El grafo requiere que el cliente del agente tenga conectado `codebase-memory-mcp`. Los nombres que siguen corresponden a operaciones del conector. Antes de consultar símbolos, seleccionar el índice que corresponde a la raíz de este proyecto.

| Herramienta | Cuándo y cómo usarla |
|---|---|
| `list_projects` / `index_repository` | Comprobar si la ruta local ya figura en la lista. Si falta al iniciar una búsqueda de código, indexar esa ruta con `repo_path`. |
| `search_graph` | Buscar el símbolo que calcula el TTL, por ejemplo con `name_pattern=".*Ttl.*"`. |
| `trace_path` | Sobre un símbolo encontrado, pedir sus llamadas con `direction="inbound"` para localizar los consumidores. |
| `get_code_snippet` | Pasar el nombre cualificado devuelto por la búsqueda para leer la definición concreta. |
| `query_graph` | Explorar relaciones en Cypher. Ejemplo mínimo: `MATCH (n) RETURN labels(n) LIMIT 5`. |
| `get_architecture` | Pedir el resumen del proyecto indexado antes de investigar límites entre paquetes. |
| `rg` | Desde la raíz, `rg -n "Cavos" specs` localiza una decisión documental. |
| Skills locales | Un cliente con soporte de skills de repositorio puede invocarlas desde el chat. En otros editores se puede abrir el mismo `SKILL.md`. Ver [comandos](commands.md). |

## Para usuarios de Soroban Pulse

Disponibilidad prevista por hito. Las dos primeras herramientas forman el MCP de M1. Se invocan desde un cliente MCP conectado, una vez construido el servidor.

| Herramienta | Entrada de ejemplo | Resultado |
|---|---|---|
| `check_contract_ttl` · M1 | `network=testnet`, `contractId` igual al ID real de un ejemplo | Ledger observado, WASM e instancia con vencimientos independientes. |
| `debug_soroban_xdr` · M1 | `network=testnet`, `kind=hash`, `value` igual al hash de la renovación | Resultado registrado. Con `kind=xdr`, simula el envelope en el estado actual. |
| `query_contract_events` · M2 | Red, contrato y rango de ledgers previamente indexado | Eventos decodificados, cursor y cobertura disponible. |

Los contratos de entrada y salida se definen en [MCP Server](../specs/mcp-server.md).
