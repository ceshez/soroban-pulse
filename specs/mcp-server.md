# MCP Server · Agentes del IDE

## Herramientas MCP de M1

El servidor usa `@modelcontextprotocol/sdk` y ofrece dos transportes: `stdio`
para integración local y Streamable HTTP en `/mcp` para clientes remotos. Ambos
requieren red explícita (`testnet` o `mainnet`) y devuelven el mismo objeto
público que el core en `structuredContent`, más un resumen en inglés en
`content`. Los logs del proceso van a stderr. Las dos herramientas son de solo
lectura.

Compatibilidad de clientes: las respuestas exitosas incluyen además un segundo
bloque de texto con el JSON completo, idéntico a `structuredContent`. Conserva
el informe para clientes que solo entregan `content` al asistente. El primer
bloque mantiene el resumen en inglés; los errores conservan su JSON saneado.

Esta integración nativa IA/IDE es una capacidad obligatoria de Fase 1, junto a TTL, Simulation Debugger y acceso Cavos/Kit. Claude Desktop y Cursor deben poder consultar contratos y depurar simulaciones/XDR desde su cliente MCP, sin copiar resultados desde pestañas web. El servidor no inicia login, firma ni patrocinio y no necesita credenciales de IA de Pulse.

| Nombre y descripción pública                                                                   | Entrada requerida                                                                                                                                    | Resultado                                                                                                                                                                                                                                      |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `check_contract_ttl` — “Check instance and WASM expiration for a Stellar contract.”            | `network`, `contractId` (StrKey de contrato).                                                                                                        | Resultado de `checkContractTtl` con filas ContractCode/ContractData Instance, estado, ledger, distancia y días/horas estimados cuando correspondan.                                                                                            |
| `debug_soroban_xdr` — “Simulate a Soroban envelope or inspect a recorded transaction by hash.” | `network`, `kind` (`xdr` o `hash`), `value` (cadena); `authMode` opcional solo con `xdr` (`enforce` por defecto, `record` o `record_allow_nonroot`). | Con `xdr`, informe de simulación y ledger actual; `record` descubre requisitos sin acreditar firmas y el resultado conserva el modo. Con `hash`, resultado histórico, ledger y envelope disponible para otra llamada explícita con `kind=xdr`. |

Declarar esquema de entrada por herramienta y esquema de salida consistente con [core](core-sdk.md). Responder a un fallo de ejecución simulado con el diagnóstico humano determinista del core, acción sugerida, evidencia y código Soroban, incluyendo `HostError`, autorización, presupuesto y almacenamiento cuando correspondan. Conservar árboles auth por dirección G/C, estado/evidencia de firma y modo de simulación, llamadas observadas con argumentos, footprint y recursos; el resumen no reemplaza el objeto ni convierte ausencias en éxito. Para una entrada inválida, devolver un error de validación. Para un fallo al consultar el RPC, devolver un error de herramienta con causa y acción posible. El servidor puede leer la configuración RPC del entorno sin exponerla al cliente.

## Arranque y conexión local

El build del workspace generará un ejecutable Node en `apps/mcp-server/dist/index.js`. Desde la raíz del proyecto compilado, el comando será:

```sh
node apps/mcp-server/dist/index.js
```

Ejemplo de configuración para un cliente de IDE que admita `mcpServers`. Sustituir la ruta del ejemplo por la ruta absoluta del clon. El proceso hereda la configuración RPC del entorno donde se inicia.

La integración local necesita una ruta absoluta al ejecutable construido y las
variables RPC del proceso. Publicar instrucciones separadas de configuración
para Claude Desktop y Cursor, con versiones del cliente probadas. Comprobar
negociación, listado y ejecución de las dos herramientas en cada cliente, no
solo en un cliente de prueba del protocolo.

```json
{
  "mcpServers": {
    "soroban-pulse": {
      "command": "node",
      "args": ["C:/projects/soroban-pulse/apps/mcp-server/dist/index.js"]
    }
  }
}
```

## Arranque y conexión remota

En Vercel, la web publica el mismo servidor de herramientas en
`https://soroban-pulse.vercel.app/api/mcp`, con salud en `/api/mcp/health`.
La documentación visible en `/mcp` deriva la URL del origen real de la web.

El ejecutable remoto es `node apps/mcp-server/dist/remote-index.js`. Escucha en
`PORT` (por defecto `8787`) y publica el endpoint Streamable HTTP en
`MCP_REMOTE_PATH` (por defecto `/mcp`). El endpoint de salud es `/healthz`.

La configuración de producción debe usar HTTPS y, si el endpoint no es
intencionalmente público, `MCP_REMOTE_TOKEN`. El servidor permite configurar
`MCP_CORS_ORIGIN` para limitar orígenes. La sesión MCP es stateless: cada
petición crea un transporte fresco y no se conserva identidad del usuario.

Un cliente compatible con MCP remoto solo necesita la URL completa, por
ejemplo `https://mcp.example.com/mcp`; no necesita el repositorio ni las
variables RPC locales. Las versiones que no admitan Streamable HTTP deben usar
la configuración `stdio`.

## Aceptación y siguiente herramienta

- Un cliente inicia el proceso, negocia MCP, lista las dos herramientas y ejecuta ambas. Verificar también que stdout contiene solo mensajes del protocolo.
- Registrar ejecución real de ambas herramientas en Claude Desktop y Cursor para Testnet/Mainnet; documentar versión, configuración sin secretos, entrada y salida. `M1-09` acredita transporte TTL y `M1-10` depuración mediante cliente MCP oficial; la puerta `G9`, dependiente de ambos, acredita ejecución en Claude Desktop/Cursor reales y bloquea `G3`. No cerrar M1 solo con un cliente de protocolo automatizado ni con la página de configuración.
- Con el mismo contrato y respuesta RPC fija, la web y MCP devuelven los mismos TTL. Con un hash y su envelope, verificar que las llamadas históricas y simuladas conservan sus orígenes y ledger. Probar XDR malformado y RPC indisponible.
- **M2** incorpora `query_contract_events` — “Query indexed contract events and their ledger coverage.” Recibe red, contrato y filtros opcionales por topics, intervalo y cursor. Devuelve los eventos, cursor, cobertura y enriquecimiento por WASM Spec o motivo de ausencia de `EventIndex.queryEvents`. Su aceptación incluye comparar la página completa con la web. [Roadmap](future-roadmap.md)

M2/M3 pertenecen a Fase 2 `Scope of Work / Soon`: Event Explorer con API abierta sin pago y Watchlist & Alerts para TTL/fallos por Webhook, Telegram y Discord. M1 exporta sus interfaces en core (`M1-14`) y los explica en la web (`M1-15`); no anuncia herramientas futuras como disponibles en `tools/list`.
