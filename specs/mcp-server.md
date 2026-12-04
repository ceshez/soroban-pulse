# MCP Server · Agentes del IDE

## Herramientas locales de M1

El servidor usa `@modelcontextprotocol/sdk` sobre `stdio`. Requiere red explícita (`testnet` o `mainnet`) y devuelve el mismo objeto público que el core en `structuredContent`, más un resumen en inglés en `content`. Los logs del proceso van a stderr. Las dos herramientas son de solo lectura.

| Nombre y descripción pública | Entrada requerida | Resultado |
|---|---|---|
| `check_contract_ttl` — “Check instance and WASM expiration for a Stellar contract.” | `network`, `contractId` (StrKey de contrato). | Resultado de `checkContractTtl` con filas, estado, ledger, distancia y días estimados cuando correspondan. |
| `debug_soroban_xdr` — “Simulate a Soroban envelope or inspect a recorded transaction by hash.” | `network`, `kind` (`xdr` o `hash`), `value` (cadena). | Con `xdr`, informe de simulación y ledger actual. Con `hash`, resultado histórico, ledger y envelope disponible para otra llamada explícita con `kind=xdr`. |

Declarar esquema de entrada por herramienta y esquema de salida consistente con [core](core-sdk.md). Responder a un fallo de ejecución simulado con el diagnóstico humano determinista del core, acción sugerida, evidencia y código Soroban, incluyendo `HostError`, autorización y presupuesto cuando correspondan. Para una entrada inválida, devolver un error de validación. Para un fallo al consultar el RPC, devolver un error de herramienta con causa y acción posible. El servidor puede leer la configuración RPC del entorno sin exponerla al cliente.

## Arranque y conexión previstos para M1

El build del workspace generará un ejecutable Node en `apps/mcp-server/dist/index.js`. Desde la raíz del proyecto compilado, el comando será:

```sh
node apps/mcp-server/dist/index.js
```

Ejemplo de configuración para un cliente de IDE que admita `mcpServers`. Sustituir la ruta del ejemplo por la ruta absoluta del clon. El proceso hereda la configuración RPC del entorno donde se inicia.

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
- Con el mismo contrato y respuesta RPC fija, la web y MCP devuelven los mismos TTL. Con un hash y su envelope, verificar que las llamadas históricas y simuladas conservan sus orígenes y ledger. Probar XDR malformado y RPC indisponible.
- **M2** incorpora `query_contract_events` — “Query indexed contract events and their ledger coverage.” Recibe red, contrato y filtros opcionales por topics, intervalo y cursor. Devuelve los eventos, cursor, cobertura y enriquecimiento por WASM Spec o motivo de ausencia de `EventIndex.queryEvents`. Su aceptación incluye comparar la página completa con la web. [Roadmap](future-roadmap.md)
