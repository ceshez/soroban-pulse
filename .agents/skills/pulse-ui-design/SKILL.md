---
name: pulse-ui-design
description: Implementa y revisa el dashboard técnico de Soroban Pulse basado en Stellar Lab.
---

# pulse-ui-design

Lee specs/design.md, specs/ui-design.md, specs/web-app.md e inspecciona design-refs/stellar-lab-dashboard.png. El estándar único es dashboard con top bar 56 px, sidebar 240 px colapsable y h1 máximo 28 px. Conserva colores claros y bordes finos. La ruta / es Overview, /ttl es TTL Guard. No introduzcas escenas decorativas ni titulares de portada.

Comprueba rutas reales, conexión de acciones a core, estados vacíos/carga/error, red/ledger y Soon para capacidades futuras. Verifica 1366 × 768, 360 px, teclado y foco. No declares firma ni patrocinio sin evidencia.

Conserva la identidad original de los componentes: campos y botones en píldora, Check TTL negro con flecha circular blanca, tarjetas redondeadas (20–24 px), métricas de 52–64 px y tipografía monoespaciada en etiquetas. El dashboard cambia layout y densidad, no elimina la estética Pulse. El h1 permanece en 24–28 px.
