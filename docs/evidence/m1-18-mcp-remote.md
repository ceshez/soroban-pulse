# M1-18 · MCP remoto y documentación

Fecha: 2026-12-06 · rama `codex/poc-core-capabilities`

## Implementación

- `apps/mcp-server/src/remote.ts` expone Streamable HTTP stateless en `/mcp`.
- `apps/mcp-server/src/remote-index.ts` arranca el listener con `PORT`,
  `MCP_REMOTE_HOST` y `MCP_REMOTE_PATH`.
- `MCP_REMOTE_TOKEN` habilita Bearer auth; `MCP_CORS_ORIGIN` limita orígenes.
- `/healthz` permite comprobar disponibilidad sin negociar MCP.
- `stdio` sigue funcionando desde `apps/mcp-server/src/index.ts`.
- `/mcp` del dashboard documenta primero conexión por URL y después el modo
  local; ya no dirige a archivos del repositorio.
- El Debugger identifica visualmente cada llamada observada como `OK` o
  `Failed here`, conservando el árbol anidado y la evidencia desplegable.

## Evidencia reproducible

Con los binarios locales del workspace:

```powershell
node node_modules\typescript\bin\tsc -p packages\core\tsconfig.build.json
node node_modules\typescript\bin\tsc -p apps\mcp-server\tsconfig.build.json
node node_modules\typescript\bin\tsc -p apps\web\tsconfig.json --noEmit
node --test apps/mcp-server/test/remote.test.mjs
node --test apps/mcp-server/test/*.test.mjs
```

Resultado observado: typecheck de core/MCP/web correcto; 2/2 pruebas remotas y
39/39 pruebas MCP correctas. La prueba remota negocia `tools/list`, ejecuta
`check_contract_ttl`, comprueba `/healthz` y verifica rechazo/aceptación de
Bearer auth. El objeto estructurado conserva la forma del core.

La suite global de core pasó 35/35 pruebas.

## Clientes

La evidencia previa de G9 confirma ejecución real del modo `stdio` en Cursor
3.33.23 y Claude Desktop 18.35363.2, con ambas herramientas y redes cubiertas:
[g9-ide-acceptance.md](g9-ide-acceptance.md).

La web Next.js se desplegó en Vercel como proyecto `soroban-pulse`, con URL
estable `https://soroban-pulse.vercel.app` y endpoint MCP
`https://soroban-pulse.vercel.app/api/mcp`. La ruta usa el mismo
`createPulseMcpServer` que `stdio` y el transporte Streamable HTTP Web Standard.
La página `/mcp` construye la URL desde su propio dominio. GET humano sin
`Accept: text/event-stream` redirige a la documentación, mientras el cliente
MCP sigue usando el protocolo.

Prueba pública con `node apps/mcp-server/test/hosted-smoke.mjs
https://soroban-pulse.vercel.app/api/mcp`: health 200, negociación, listado
`check_contract_ttl`/`debug_soroban_xdr` y ejecución TTL Testnet ledger
6118369 y Mainnet ledger 65865668. Repetición final: Testnet ledger
6118435, Mainnet ledger 65865734 y `debug_soroban_xdr` con hash histórico
Testnet devolvió informe sin `isError`. Vercel tiene configurado
`STELLAR_MAINNET_RPC_URL` en producción. Build Next.js local compila las rutas
`/api/mcp` y `/api/mcp/health`; el despliegue se marcó READY. Falta registrar
aceptación remota completa de ambas herramientas en Cursor y Claude Desktop.

Cursor mostró `soroban-pulse-remote` como Connected y expuso
`check_contract_ttl` y `debug_soroban_xdr` tras habilitar la entrada URL en
`.cursor/mcp.json`. Claude (conector personalizado en la cuenta Pro) validó
`https://soroban-pulse.vercel.app/api/mcp`, detectó las dos herramientas de
solo lectura y ejecutó `check_contract_ttl` para el contrato Testnet del
ejemplo: ledger 6118430, sin error, Instance/WASM Healthy. Prueba visible en
el chat de Claude `01250f18-a086-4117-bda2-afd88dc6051f`. Claude Desktop
tenía un borrador de otro asunto abierto; se conservó intacto. La prueba de
Claude se hizo en el cliente web de la misma cuenta, no en Desktop.

Una petición GET humana a `/api/mcp` devuelve 302 a `/mcp`; un cliente MCP
con `Accept: text/event-stream` mantiene el transporte y negocia normalmente.
Codex CLI registró globalmente `soroban-pulse-remote` con esa URL y `codex mcp
list` confirmó estado enabled. El chat actual no recarga herramientas MCP en
caliente; la ejecución real de las herramientas se acreditó con el cliente
oficial y Claude web.

Nota de entorno: el comando `npm` global falló antes de ejecutar porque apunta a
`C:\Users\carlo\AppData\Roaming\npm\node_modules\npm\bin\npm-cli.js`, que no
existe. La verificación se hizo con TypeScript, Node y las dependencias locales.

## Prueba adicional aportada por el usuario · 2026-12-06

El usuario aportó [la salida completa](m1-18-remote-sdk-result.json) de un script Node que abrió `StreamableHTTPClientTransport` contra la URL pública y llamó ambas herramientas. `check_contract_ttl` devolvió `isError` ausente, Testnet ledger 6119326, instancia/WASM Healthy; `debug_soroban_xdr` devolvió `isError` ausente, `origin=history`, ledger 6081603 y hash `db8e873f5df827bd507c4a353e65ff78e5be814519d15c1162bdc2081c55fefe`. Esta evidencia fortalece el transporte remoto y la ejecución de las dos herramientas por cliente SDK. El script se ejecutó fuera de los catálogos de herramientas de Cursor y Claude Desktop; M1-18 sigue en curso hasta comprobar ambas allí.
