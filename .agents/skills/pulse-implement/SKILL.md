---
name: pulse-implement
description: Implementa un ticket de Soroban Pulse desde state.md con dependencias cerradas, una superficie por ticket y evidencia de aceptación reproducible.
---

# pulse-implement

Lee **primero** [state.md](../../../state.md). Selecciona la fila indicada por el usuario o una pendiente cuyos bloqueadores estén `hecho`; si falta una aprobación o dependencia, trabaja solo en la puerta habilitada o explica el bloqueo. Lee las specs de la fila, [arquitectura](../../../specs/architecture.md), [plan](../../../docs/implementation-plan.md) y [memoria](../../../docs/memory.md). Una fila debe ser implementable desde cero por un agente sin contexto de chat.

Reserva la fila con responsable, rama/worktree y hora antes de editar. Comprueba cambios ajenos en git. Implementa exactamente la capacidad observable de su superficie: backend puede cambiar core y adaptador HTTP; frontend consume contratos ya cerrados y no cambia lógica backend; MCP usa el core sin duplicar interpretación. Conserva pocos módulos profundos (`ttl`, `debug`, `events`, `watch`) y una API pública pequeña. No añadas interfaces o capas para funciones sin consumidor.

**Si el ticket es frontend:** abre [UI](../../../specs/ui-design.md) e inspecciona visualmente todas las imágenes citadas en la fila antes de codificar. Usa sus tokens, jerarquía, composición y estados; verifica móvil, teclado, foco y datos largos. Si la vista aún no está especificada, detente en la puerta de diseño correspondiente.

Prueba el criterio de aceptación de la fila con el nivel de evidencia que exige: fixture para lógica, cliente MCP real para transporte, URL pública para despliegue, hash y relectura para renovación. Una simulación no demuestra una transacción confirmada. Registra comandos/resultados y artefactos en `state.md`, cambia a `hecho` solo si todo pasó y añade el movimiento. Si una API contradice la spec, registra `bloqueado` con prueba y condición de desbloqueo. Deja el relevo mediante `pulse-handoff`.
