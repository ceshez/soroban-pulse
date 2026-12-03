---
name: pulse-core
description: Aplica el contrato del core de Soroban Pulse al revisar o implementar TTL, simulaciones, XDR o interfaces de indexación y actividad.
---

# pulse-core

Parte de [Core SDK](../../../specs/core-sdk.md) y de los límites de [arquitectura](../../../specs/architecture.md). Ubica la operación y el hito del pedido. Para código existente, descubre el símbolo mediante el grafo indicado en [AGENTS.md](../../../AGENTS.md).

Para TTL, compara instancia, ejecutable y ledger de lectura por fila. Al preparar una extensión, verifica elegibilidad, objetivo relativo, cotización para la cuenta y red Testnet. Para XDR, separa resultado histórico, simulación, autorizaciones registradas y evidencia diagnóstica. Identifica cada dato como observado, derivado o ausente.

Selecciona la respuesta RPC controlada que reproduzca el caso y especifica la salida observable. En una revisión documental devuelve la interfaz, el criterio y cualquier vacío. En implementación verifica el criterio por la entrada pública y registra el resultado obtenido.
