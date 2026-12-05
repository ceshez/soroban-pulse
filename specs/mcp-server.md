# MCP Server · Agentes del IDE

## Herramientas locales de M1

El servidor usa `@modelcontextprotocol/sdk` sobre `stdio`. Requiere red explícita (`testnet` o `mainnet`) y devuelve el mismo objeto público que el core en `structuredContent`, más un resumen en inglés en `content`. Los logs del proceso van a stderr. Las dos herramientas son de solo lectura.

Esta integración nativa IA/IDE es una capacidad obligatoria de Fase 1, junto a TTL, Simulation Debugger y acceso Cavos/Kit. Claude Desktop y Cursor deben poder consultar contratos y depurar simulaciones/XDR desde su cliente MCP, sin copiar resultados desde pestañas web. El servidor no inicia login, firma ni patrocinio y no necesita credenciales de IA de Pulse.

| Nombre y descripción pública | Entrada requerida | Resultado |
|---|---|---|
| `check_contract_ttl` — “Check instance and WASM expiration for a Stellar contract.” | `network`, `contractId` (StrKey de contrato). | Resultado de `checkContractTtl` con filas ContractCode/ContractData Instance, estado, ledger, distancia y días/horas estimados cuando correspondan. |
| `debug_soroban_xdr` — “Simulate a Soroban envelope or inspect a recorded transaction by hash.” | `network`, `kind` (`xdr` o `hash`), `value` (cadena); `authMode` opcional solo con `xdr` (`enforce` por defecto, `record` o `record_allow_nonroot`). | Con `xdr`, informe de simulación y ledger actual; `record` descubre requisitos sin acreditar firmas y el resultado conserva el modo. Con `hash`, resultado histórico, ledger y envelope disponible para otra llamada explícita con `kind=xdr`. |

Declarar esquema de entrada por herramienta y esquema de salida consistente con [core](core-sdk.md). Responder a un fallo de ejecución simulado con el diagnóstico humano determinista del core, acción sugerida, evidencia y código Soroban, incluyendo `HostError`, autorización, presupuesto y almacenamiento cuando correspondan. Conservar árboles auth por dirección G/C, estado/evidencia de firma y modo de simulación, llamadas observadas con argumentos, footprint y recursos; el resumen no reemplaza el objeto ni convierte ausencias en éxito. Para una entrada inválida, devolver un error de validación. Para un fallo al consultar el RPC, devolver un error de herramienta con causa y acción posible. El servidor puede leer la configuración RPC del entorno sin exponerla al cliente.

## Arranque y conexión previstos para M1

El build del workspace generará un ejecutable Node en `apps/mcp-server/dist/index.js`. Desde la raíz del proyecto compilado, el comando será:

```sh
node apps/mcp-server/dist/index.js
```

Ejemplo de configuración para un cliente de IDE que admita `mcpServers`. Sustituir la ruta del ejemplo por la ruta absoluta del clon. El proceso hereda la configuración RPC del entorno donde se inicia.

Publicar instrucciones separadas de instalación/configuración para Claude Desktop y Cursor, con versiones del cliente probadas, ruta absoluta real y variables RPC por red. Comprobar negociación, listado y ejecución de las dos herramientas en cada cliente, no solo en un cliente de prueba del protocolo.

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

## Aceptación y siguiente herramienta

- Un cliente inicia el proceso, negocia MCP, lista las dos herramientas y ejecuta ambas. Verificar también que stdout contiene solo mensajes del protocolo.
- Registrar ejecución real de ambas herramientas en Claude Desktop y Cursor para Testnet/Mainnet; documentar versión, configuración sin secretos, entrada y salida. `M1-09` acredita transporte TTL y `M1-10` depuración mediante cliente MCP oficial; la puerta `G9`, dependiente de ambos, acredita ejecución en Claude Desktop/Cursor reales y bloquea `G3`. No cerrar M1 solo con un cliente de protocolo automatizado ni con la página de configuración.
- Con el mismo contrato y respuesta RPC fija, la web y MCP devuelven los mismos TTL. Con un hash y su envelope, verificar que las llamadas históricas y simuladas conservan sus orígenes y ledger. Probar XDR malformado y RPC indisponible.
- **M2** incorpora `query_contract_events` — “Query indexed contract events and their ledger coverage.” Recibe red, contrato y filtros opcionales por topics, intervalo y cursor. Devuelve los eventos, cursor, cobertura y enriquecimiento por WASM Spec o motivo de ausencia de `EventIndex.queryEvents`. Su aceptación incluye comparar la página completa con la web. [Roadmap](future-roadmap.md)

M2/M3 pertenecen a Fase 2 `Scope of Work / Soon`: Event Explorer con API abierta sin pago y Watchlist & Alerts para TTL/fallos por Webhook, Telegram y Discord. M1 exporta sus interfaces en core (`M1-14`) y los explica en la web (`M1-15`); no anuncia herramientas futuras como disponibles en `tools/list`.
