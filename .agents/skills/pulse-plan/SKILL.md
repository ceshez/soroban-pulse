---
name: pulse-plan
description: Crea o revisa el plan y los tickets de Soroban Pulse para sesiones independientes, con cortes verticales por superficie, bloqueadores y aceptación.
---

# pulse-plan

Lee primero [state.md](../../../state.md), luego [milestones](../../../milestones.md), [memoria](../../../docs/memory.md), [arquitectura](../../../specs/architecture.md) y las specs del área. Contrasta el plan actual en [implementation-plan.md](../../../docs/implementation-plan.md) antes de cambiarlo. Si el usuario pide solo una propuesta, no muevas tickets de estado.

## Al planificar

1. Define el resultado demostrable del hito y las capacidades observables. Empieza una implementación nueva por una puerta de scaffolding que fije estructura, límites de importación, configuración, scripts y versiones. Mantén pocos módulos de dominio profundos con interfaces públicas pequeñas; crea los módulos posteriores solo cuando tengan consumidor.
2. Convierte cada capacidad en tickets que un agente recién llegado pueda completar con el repositorio y su fila. Un ticket implementa un comportamiento y pertenece a **una** superficie: backend (core más adaptador si hace falta), frontend o MCP. Nunca mezcles frontend y backend en el mismo ticket. Usa puertas separadas para aprobaciones, scaffolding, experimentos de compatibilidad y aceptación integral.
3. Para cada ticket escribe ID, bloqueadores que deben estar `hecho`, specs exactas que debe leer, criterio de aceptación observable y lugar para evidencia. El frontend debe citar [UI](../../../specs/ui-design.md) y las imágenes pertinentes de `design-refs`; si esa vista no tiene spec visual, crea una puerta para definirla y aprobarla antes del ticket.
4. Mantén dependencias acíclicas y en orden de ejecución. En el plan explica qué contrato pequeño entrega cada ticket, cómo verificarlo y los errores de diseño o API que hay que evitar. Distingue una decisión de spec de una operación realmente comprobada. No marques aprobación ni implementación por haber redactado el plan.

Al terminar, comprueba que todos los IDs y bloqueadores existen, que cada ticket tiene una sola superficie y aceptación, que los tickets frontend citan imágenes y UI, y que enlaces locales resuelven. Actualiza el relevo solo con hallazgos comprobados.
