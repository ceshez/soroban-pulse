# Comandos de chat

Escribe el nombre de la skill y tu petición en el chat del agente que tenga abierto este repositorio. Los ejemplos se refieren a las rutas desde la raíz.

| Invocación y ejemplo | Lee | Escribe y devuelve |
|---|---|---|
| [`$pulse-context`](../.agents/skills/pulse-context/SKILL.md) «Retoma el trabajo en TTL Guard». | Primero `state.md`; después `AGENTS.md`, memoria, milestones, plan y spec del área. | Solo lectura. Resume fase, decisiones aplicables, evidencia y siguiente acción. |
| [`$pulse-remember`](../.agents/skills/pulse-remember/SKILL.md) «Registra la decisión confirmada de mostrar el ledger del caso grabado». | Memoria y spec afectada. | Actualiza decisiones en `docs/memory.md` si aporta información nueva. Devuelve la referencia o la discrepancia encontrada. |
| [`$pulse-handoff`](../.agents/skills/pulse-handoff/SKILL.md) «Deja el relevo de la revisión del debugger». | Memoria, evidencia de la sesión y ticket cuando exista. | Reemplaza la sección de relevo en `docs/memory.md` con comprobación, cuestión pendiente y siguiente paso. |
| [`$pulse-core`](../.agents/skills/pulse-core/SKILL.md) «Revisa el caso de una instancia sin WASM independiente». | Arquitectura, core y criterio del hito. | En revisión devuelve hallazgo y prueba. En implementación trabaja sobre `packages/core` y sus pruebas del ticket. |
| [`$pulse-ui-design`](../.agents/skills/pulse-ui-design/SKILL.md) «Revisa la confirmación de renovación en móvil». | Specs de web y UI, imágenes de referencia y vista si existe. | Devuelve hallazgos por estado. Si se pide implementar, modifica la vista de `apps/web` correspondiente. |
| [`$pulse-mcp`](../.agents/skills/pulse-mcp/SKILL.md) «Comprueba la paridad de la consulta por hash». | Specs de MCP y core, respuesta RPC de prueba y adaptadores disponibles. | Devuelve evidencia por herramienta. En implementación modifica `apps/mcp-server` y sus pruebas del ticket. |
| [`$pulse-plan`](../.agents/skills/pulse-plan/SKILL.md) «Revisa los tickets de M2». | `state.md`, hitos, plan y specs afectadas. | Ajusta cortes verticales, puertas, bloqueadores, lecturas y aceptación sin inventar progreso. |
| [`$pulse-implement`](../.agents/skills/pulse-implement/SKILL.md) «Implementa M1-01». | Primero `state.md`; luego bloqueadores, specs, plan y código del ticket. | Reserva una sola superficie, implementa y registra evidencia de aceptación y relevo. |
| [`$pulse-review`](../.agents/skills/pulse-review/SKILL.md) «Revisa M1-01». | Primero `state.md`; luego diff, specs, aceptación y evidencia. | Hallazgos accionables con ubicación y pruebas; solo lectura salvo petición de corrección. |
