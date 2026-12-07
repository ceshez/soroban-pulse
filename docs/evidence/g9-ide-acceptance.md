# G9 · aceptación de clientes MCP · 2026-12-05

## Avance 2026-12-06 · paridad automática verificada

`node scripts/verify-g9-parity.mjs` pasó16/16 comparaciones exactas core/handlers web reales/MCP stdio, con datos SDK fijos por red. Incluye TTL dispar/SAC/ausente/sin cadencia y Debug simulación éxito/Auth e historial éxito/fallo. [Objetos completos](g9-parity.json). Sustituye la comparación anterior que solo serializaba core con Response.json, sin ejecutar el handler.

Se instaló **soroban-pulse-g9-fixture** como entrada independiente en Cursor y Claude Desktop, conservando soroban-pulse y pencil; backups locales sin publicar. El servidor no tiene RPC externo. G9 sigue en curso hasta observar igualdad exacta de los resultados fijos desde ambos clientes reales. [Pasos y prompt manual](g9-manual-parity.md). El usuario ejecuta las interacciones que consumen cuota del asistente. Tras verificar, quitar únicamente la entrada de fixture con `node scripts/setup-g9-clients.mjs --remove`.

**Intento 2026-12-06:** una sesión cuyo catálogo solo exponía `project-0-puravida hackathon-soroban-pulse` y `project-0-puravida hackathon-soroban-pulse-remote` informó que no tenía `soroban-pulse-g9-fixture`; correctamente no ejecutó las cuatro llamadas. Los JSON de `.cursor/mcp.json` y `%APPDATA%/Claude/claude_desktop_config.json` sí contienen el fixture con ejecutable y script existentes. El catálogo de Codex y los de Cursor/Claude Desktop son independientes. Un cliente SDK oficial inició directamente el proceso fixture, listó las dos herramientas y ejecutó TTL Testnet (ledger fijo 1000) y Debug hash Testnet (`origin=history`, ledger fijo 99), sin `isError`. Falta la ejecución dentro de Cursor y Claude Desktop; no atribuirla a ese intento. El reintento de `node scripts/verify-g9-parity.mjs` en esta sesión falló en la resolución de esbuild (`Cannot read directory "..": Access is denied`) antes de ejecutar casos; la evidencia 16/16 previa no se sustituyó.

## Preparación observada

- `M1-09` y `M1-10` figuran hechos y el servidor compilado existe en `apps/mcp-server/dist/index.js`. Las 37 pruebas MCP y los probes de protocolo constan en sus evidencias; no sustituyen G9.
- Cursor 3.16.17 está instalado. Se creó configuración **local** de proyecto en `.cursor/mcp.json` con ruta absoluta al Node 24.15.0 y al servidor compilado, más endpoints RPC públicos para Testnet/Mainnet. El JSON se analizó correctamente y ambas rutas existen. Se ignora en Git porque contiene rutas de esta máquina.
- El usuario inició sesión en Cursor. En el IDE local se abrió este proyecto y se habilitó el servidor `soroban-pulse` desde Customize → MCPs. Tras `Reload`, Cursor mostró `Local: Connected` y las dos herramientas habilitadas: `check_contract_ttl` y `debug_soroban_xdr`.
- El modelo inicial `Composer 2.5 Fast` mostró `Model unavailable on Free`. Se eligió `Switch to Auto` y Cursor procesó las consultas. Esto consumió una interacción del plan gratuito; no se editaron archivos desde Cursor.
- Existe `%APPDATA%/Claude/claude_desktop_config.json` con una entrada MCP ajena llamada `pencil`. Claude Desktop no se encontró en la ubicación de instalación comprobada. No se modificó su configuración.

## Ejecución real en Cursor

Cursor 3.16.17, sesión del usuario, proyecto local, 2026-12-05 ~14:12 CST. El agente mostró `Explored 1 search, 2 tools` en cada consulta, seguido de resultados de ambas herramientas. Entradas públicas, sin secretos:

| Herramienta / red | Entrada | Resultado observado en Cursor |
|---|---|---|
| `check_contract_ttl` / Testnet | `CAYPAQDKNWMHRATKU5DQ327VDHVRSIVK7UGVWT2A5SUZCUFTLUHXH2JA` | Ledger 6095578; instancia y WASM activos hasta 7719567; healthy; sin error. |
| `check_contract_ttl` / Mainnet | `CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA` | Ledger 65843077; instancia activa hasta 68745049; WASM `not_applicable` por ser Stellar Asset Contract; sin error. |
| `debug_soroban_xdr` / Testnet | `kind=hash`, `db8e873f5df827bd507c4a353e65ff78e5be814519d15c1162bdc2081c55fefe` | Consulta histórica grabada sin resimulación, ledger 6081603; `success`; sin error. |
| `debug_soroban_xdr` / Mainnet | `kind=xdr`, envelope público de `docs/evidence/m1-10-mcp-live.json` | Simulación actual en ledger 65843084, auth `enforce`; `success`; sin error. |

La conexión, descubrimiento y ejecución real desde Cursor quedaron observados. Los ledgers de estas lecturas son posteriores a los probes de M1-09/10; no se comprobó aún paridad exacta con una misma respuesta RPC fija ni se probó un error inducido desde el IDE.

## Aceptación pendiente

Falta repetir descubrimiento y ejecución de las dos herramientas en ambas redes desde Claude Desktop cuando esté instalado y configurado. Falta comprobar paridad con web/core para una misma lectura: un ledger posterior puede cambiar el TTL, así que comparar origen/red/estructura y usar una respuesta RPC fija para igualdad exacta. También falta un error distinguible observado en cada IDE. Una lista de herramientas sin ejecución real no cierra G9.

Entradas públicas sugeridas:

| Herramienta | Testnet | Mainnet |
|---|---|---|
| `check_contract_ttl` | `{"network":"testnet","contractId":"CAYPAQDKNWMHRATKU5DQ327VDHVRSIVK7UGVWT2A5SUZCUFTLUHXH2JA"}` | `{"network":"mainnet","contractId":"CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA"}` |
| `debug_soroban_xdr` | `{"network":"testnet","kind":"hash","value":"db8e873f5df827bd507c4a353e65ff78e5be814519d15c1162bdc2081c55fefe"}` | Reutilizar un XDR Mainnet público de los ejemplos de `docs/evidence/m1-10-mcp-live.json` con `kind=xdr`, o consultar un hash retenido Mainnet conocido; no inventar un historial. |

La herramienta de depuración es de solo lectura, pero una simulación puede usar RPC. Las pruebas extensas o que consuman recursos importantes corresponden al usuario; describir los pasos exactos cuando hagan falta. No compartir sesiones, tokens ni configuración privada del IDE.

## Reprueba tras actualizar Cursor y configurar Claude Desktop

2026-12-05 ~14:40 CST. Cursor 3.33.23 (Grok Build) conservó `soroban-pulse` conectado y mostró las dos herramientas habilitadas. En una conversación del IDE se observaron cuatro ejecuciones reales con entradas públicas:

| Herramienta / red | Resultado observado |
|---|---|
| TTL / Testnet | Contrato `CAYPAQDKNWMHRATKU5DQ327VDHVRSIVK7UGVWT2A5SUZCUFTLUHXH2JA`, ledger 6095878, instancia/WASM activos hasta 7719567, healthy. |
| TTL / Mainnet | Contrato `CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA`, ledger 65843378, instancia activa hasta 68745049 y WASM `not_applicable` (SAC). |
| Debug hash / Testnet | Hash `db8e873f5df827bd507c4a353e65ff78e5be814519d15c1162bdc2081c55fefe`, historial ledger 6081603, `success`, sin resimulación. |
| Debug XDR / Mainnet | Envelope público de `docs/evidence/m1-10-mcp-live.json`, simulación ledger 65843378, `enforce`, `success`. |

Otra conversación indujo errores: TTL con `contractId=invalid` devolvió error MCP `-32602` con validación StrKey/checksum; Debug XDR con `kind=xdr,value=invalid` devolvió `code=invalid_xdr` y mensaje en inglés. No se editaron archivos desde el IDE.

Claude Desktop 18.35363.2 estaba instalado y autenticado con plan Free. Su configuración `%APPDATA%/Claude/claude_desktop_config.json` ya contenía `pencil`; se añadió `soroban-pulse` preservando esa entrada, con Node absoluto, `apps/mcp-server/dist/index.js` y RPC públicos. Se guardó copia local `.bak-soroban-pulse`. Tras salir y reiniciar, el menú Chat → Conectores mostró ambos servidores habilitados. Claude Code no intervino.

En un chat de Claude Desktop se observó descubrimiento de herramientas, solicitud de aprobación por herramienta y ejecución tras `Permitir una vez`:

| Herramienta | Resultado observado |
|---|---|
| `check_contract_ttl` / Testnet | Misma entrada pública de Cursor, ledger 6095940, instancia/WASM activos hasta 7719567, healthy. |
| `debug_soroban_xdr` / Testnet | Mismo hash público, historial ledger 6081603, `success`, sin resimulación. |

La lectura TTL/Mainnet también pasó en Claude Desktop: contrato SAC anterior, ledger 65843456, instancia activa hasta 68745049 y WASM `not_applicable`. El primer intento Debug XDR/Mainnet recibió `invalid_xdr` antes de simular. La inspección del argumento real enviado por Claude reveló **200 caracteres**, frente a los **204** del envelope de `m1-10-mcp-live.json`: faltaba un bloque `BAQE` en el prompt. El SDK local decodificó la versión completa como envelope de una operación. Una comprobación posterior con cliente MCP oficial llegó al RPC y devolvió `rpc_unavailable` de Mainnet; fue un fallo transitorio observado, no una conclusión sobre la validez del XDR. El primer intento confirma que Claude muestra un error estructurado.

Se repitió `debug_soroban_xdr` en Claude Desktop con el valor completo de 204 caracteres y se verificó la coincidencia antes del envío. Tras `Permitir una vez`, la herramienta devolvió simulación Mainnet **success**, modo `enforce`, ledger **65847515**. Quedan cubiertas las cuatro combinaciones herramienta/red en Cursor y Claude Desktop. **G9 sigue en curso** solo por la paridad exacta core/web/IDE sobre una misma respuesta RPC fija. Los ledgers vivos distintos de Cursor y Claude son esperables y no prueban igualdad exacta. No hace falta Claude Code ni otro login. No se enviaron transacciones ni se firmó.
