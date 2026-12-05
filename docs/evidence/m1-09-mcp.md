# M1-09 · consultar TTL por MCP

Ejecución del 2026-12-04 23:39 CST (`2026-12-05T05:39:42.555Z`). Herramienta implementada: `check_contract_ttl`, de solo lectura. M1-10 y la aceptación real Claude Desktop/Cursor de G9 permanecen pendientes.

## Contrato observado

- `apps/mcp-server/dist/index.js` inicia el servidor MCP 0.1.0 por stdio. La factory `createPulseMcpServer` permite inyectar el RPC para pruebas sin cambiar el core. Solo se anuncia la herramienta TTL; ninguna herramienta futura ni de firma.
- SDK MCP fijado 1.32.2, Stellar SDK 17.5.0 y Zod 4.6.7. Se consultaron las declaraciones y código de la versión instalada (`server/mcp`, `client/index`, transportes stdio y ejemplo `mcpServerOutputSchema`) antes de usar la API.
- Entrada Zod estricta: `network` obligatorio Testnet/Mainnet y `contractId` con forma StrKey y checksum válidos. Salida Zod: objeto público completo `ContractTtlResult`, con tuple instancia/WASM, ledger propio por fila, días/horas/riesgo opcionales y motivos de ausencia. El resumen de `content` está en inglés y no sustituye el objeto de `structuredContent`.
- Error RPC: `isError: true` y texto JSON `{code,message,network}`. Códigos `rpc_not_configured` y `rpc_unavailable`; el SDK identifica entradas inválidas con `Input validation error`. Los errores omiten `structuredContent`: una prueba detectó que el cliente 1.32.2 valida cualquier contenido estructurado contra el esquema de éxito incluso con `isError`, aunque el servidor omite esa validación. La corrección conserva el código real y evita convertir un fallo RPC en error de esquema.
- Solo stderr recibe diagnósticos de proceso. No se publican endpoints, cabeceras ni mensajes brutos del proveedor. Los tests introducen un marcador de credencial en una excepción y comprueban su ausencia en respuesta y stderr.

## Prueba de protocolo y paridad

`npm test -w @pulse/mcp-server`: **14/14 pasan**, compilación TypeScript incluida. Cliente oficial `Client` y `StdioClientTransport` arrancan un proceso Node, negocian, listan y ejecutan TTL. Diez recorridos cruzan Testnet/Mainnet con TTL dispares/Healthy-Critical, umbral At risk, clave ausente, SAC y cadencia ausente. El objeto MCP coincide byte a byte en su representación JSON con `Response.json(checkContractTtl(...))`, la misma serialización del adaptador HTTP; ninguna lógica TTL se reimplementa en MCP.

Las cuatro pruebas restantes cubren red/StrKey/checksum/campos extra inválidos; fallo RPC sin fuga de credenciales; entrada de producción con configuración Mainnet ausente y Testnet inaccesible; y captura de stdout bruto con tres respuestas que pasan `JSONRPCMessageSchema`, mientras el diagnóstico queda en stderr. El cliente oficial no detecta errores de protocolo.

Comandos adicionales: build MCP, typecheck MCP, ESLint focal, Prettier y `git diff --check` pasan. La prueba MCP está integrada en `npm test` raíz tras la suite core. El comando focal compila core antes de MCP para no depender de tipos `dist` antiguos; no hay recursión entre scripts. El agente principal ejecutará el conjunto final tras integrar las demás superficies.

## Lectura RPC real

`node scripts/probe-mcp-ttl.mjs` inicia el **entrypoint construido de producción**, usando el cliente oficial y endpoints públicos explícitos al crear el proceso hijo. No carga `.env.local` ni toma endpoints privados del entorno.

| Red/caso | Ledger | Resultado |
|---|---|---|
| Testnet sano · `CDLZ…CYSC` | 6085107 | Instancia activa hasta 8837665, Healthy, 159.29155092592592 días / 3822.9972222222223 horas estimadas. |
| Testnet riesgo · `CDVE…5ZMZ` | 6085107 | Instancia activa hasta 6202562, At risk, 6.797164351851852 días / 163.13194444444446 horas estimadas. |
| Mainnet · `CAS3…OWMA` | 65832608 | Instancia activa hasta 68745049, 2912441 ledgers restantes; no se inventan días/horas/riesgo porque falta cadencia. |

Los tres contratos vivos usados son SAC: la fila WASM declara `not_applicable` con motivo. Las filas WASM activas y sus ledgers distintos se verifican con los fixtures de protocolo, sin afirmar una lectura viva WASM que no ocurrió. stdout no presenta errores de protocolo y stderr está vacío en el probe exitoso.

Entradas completas, esquemas anunciados y respuestas están en [m1-09-mcp-live.json](m1-09-mcp-live.json). Instalación y configuración reproducibles por cliente: [README MCP](../../apps/mcp-server/README.md). Las instrucciones de clientes no acreditan versiones ni ejecuciones reales; eso sigue siendo condición de G9 y G3.
