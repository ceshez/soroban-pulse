---
name: pulse-remember
description: Registra una decisión confirmada de Soroban Pulse con fecha, motivo y referencia cuando se pide conservarla entre sesiones.
---

# pulse-remember

Busca la decisión en [memoria](../../../docs/memory.md) y en la spec correspondiente según [AGENTS.md](../../../AGENTS.md). Identifica el enunciado confirmado y por qué cambia una decisión futura.

Si ya está documentada, devuelve la referencia. Si la confirmación contradice la spec vigente, cita ambos puntos y pide resolver cuál prevalece antes de registrar el cambio como decisión. Una idea pendiente se puede mencionar en el relevo si el usuario lo pide.

Añade a la tabla de decisiones la fecha, la formulación acordada, el motivo y un enlace relativo a la spec. Conserva el historial y devuelve la fila incorporada. El estado de un ticket se registra en su propio ledger.
