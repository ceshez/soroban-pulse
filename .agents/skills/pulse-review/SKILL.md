---
name: pulse-review
description: Revisa código de un ticket de Soroban Pulse contra su spec, bloqueadores, frontera frontend/backend y criterios de aceptación, sin implementar cambios por defecto.
---

# pulse-review

Lee **primero** [state.md](../../../state.md). Identifica ticket, diff, dependencias y evidencia; lee las specs de su fila, [arquitectura](../../../specs/architecture.md) y el [plan](../../../docs/implementation-plan.md). Usa el grafo de código indicado en `AGENTS.md` para localizar símbolos y rutas; inspecciona el diff concreto. Si revisas frontend, abre [UI](../../../specs/ui-design.md) e inspecciona visualmente las imágenes citadas por el ticket antes de juzgar composición o estados.

Revisa en este orden: (1) comportamiento y aceptación real, incluidos casos límite; (2) seguridad de red, firma y datos cuando aplique; (3) frontera de una sola superficie por ticket y paridad de contratos; (4) módulos profundos e interfaces pequeñas, sin lógica duplicada en adaptadores; (5) accesibilidad y fidelidad visual para frontend. Señala si falta un bloqueador cerrado o evidencia reproducible. Una prueba mock no satisface criterios de URL, red o MCP real.

Entrega hallazgos accionables con severidad, archivo/línea, impacto y forma de reproducir. Separa fallos comprobados de riesgos por verificar. Si no hay hallazgos, dilo y enumera qué criterios sí verificaste y cuáles siguen sin evidencia. La revisión es de solo lectura salvo que el usuario pida corregir; no marques un ticket `hecho` por revisión sin evidencia de aceptación completa.
