# Arquitectura · Soroban Pulse

## PoC · M1

El mismo contrato o envelope y la misma respuesta RPC deben producir el mismo diagnóstico en la web pública y en el IDE. El punto de variación es la interfaz de usuario. La interpretación vive en [core](core-sdk.md).

| Unidad | Responsabilidad y dependencias |
|---|---|
| `packages/core` | TypeScript y `@stellar/stellar-sdk`. Cliente RPC inyectable por red, lectura del ledger, construcción de transacciones sin firmar y transformación de XDR a resultados serializables. |
| `apps/web` | Next.js y Tailwind. La capa de servidor selecciona el RPC según la red y llama al core. El cliente presenta los resultados y conecta Cavos o Stellar Wallets Kit para firmar una renovación. |
| `apps/mcp-server` | Proceso Node con `@modelcontextprotocol/sdk`, local por `stdio`. Valida la entrada, llama al core y devuelve contenido estructurado y un resumen en inglés. |
| IDE | El agente del usuario interpreta los datos recibidos por MCP. Las explicaciones que muestra la web proceden de reglas del core. |

## Red, identidad y envío

- El identificador público de red es `testnet` o `mainnet`. El entorno del servidor configura un endpoint RPC por red. El core usa la passphrase correspondiente. El cliente envía el identificador de red y todos los resultados lo devuelven.
- Consultar o simular requiere acceso al RPC. Una consulta anónima puede cotizar con una cuenta pública de simulación configurada en Testnet. La cotización definitiva se calcula para la cuenta conectada.
- Para renovar, el servidor web prepara en Testnet una sola operación sobre las claves mostradas y el plazo de 30/90 días. El cliente obtiene el consentimiento; Cavos o una wallet de Stellar Wallets Kit firma. La ruta de envío verifica red, operación, cuenta, plazo y correspondencia con la preparación antes de enviar o solicitar patrocinio. El patrocinio Cavos se confirma por preparación, nunca se infiere por conectar la cuenta. Mainnet solo admite lecturas y simulaciones en Pulse.
- El hash identifica un envío pendiente. Consultar su resultado antes de reintentar ante un timeout. La evidencia de éxito requiere transacción confirmada y relectura del estado afectado.

## Extensión posterior

M2 añade un proceso de ingesta, almacenamiento persistente y consultas desde la web y MCP. M3 añade suscripciones, procesamiento de actividad e intentos de entrega por destino. El core expone interfaces para decodificar, consultar y evaluar reglas. Los adaptadores gestionan cursores, almacenamiento y credenciales de canales. El CLI futuro consumirá el mismo núcleo. [Contratos de extensión](core-sdk.md) · [Dependencias y aceptación](future-roadmap.md)
