# Dashboard de Soroban Pulse

El único estándar de UI es el workspace técnico de [Stellar Lab](../design-refs/stellar-lab-dashboard.png), con paleta clara de Pulse. La composición normativa está en [design.md](design.md). Las antiguas imágenes inspo son archivo histórico y no gobiernan nuevas pantallas.

## Tokens y composición

Canvas #F2F2F0; surface #FFFFFF; ink #111111; muted #626864; line #D2D4D5; signal #F15B25. Inter con fallback sans-serif para controles; IBM Plex Mono con fallback monospace para datos. h1 de 24–28 px como máximo; h2 de 16–18 px; cuerpo 14 px; metadatos 12 px. Bordes de 1 px, radios de 20–24 px y separación de 12–24 px. No reservar espacio para ilustraciones decorativas.

Top bar fijo de 56 px; sidebar de 240 px colapsable; contenido con offset de ambos. En móvil, navegación estrecha con nombres accesibles y controles que se ajustan sin overflow global. El buscador y resultado principal tienen prioridad sobre decoración. Las listas largas pueden desplazarse dentro de su panel.

## Estados y verificación

Comprobar Overview en /, TTL en /ttl, Debugger en /debugger y XDR Tools en /xdr. En 1366 × 768 px, entrada y resumen visible antes de scroll manual; en 360 px, controles utilizables sin scroll horizontal global. Tab, Shift+Tab, Enter, foco visible, zoom 200 % y contraste mínimo 4.5:1. Mostrar fuente, red y ledger; datos ausentes como Unavailable; nunca inventar valores, conexión o éxito. Scope of Work / Soon identifica Watchlist & Alerts (/watchlist) y Event Explorer (/events) de Fase 2. Sus rutas informativas conservan shell; sin controles de activación hasta M2/M3. TTL se consulta al pegar un Contract ID válido y muestra días/horas y semáforo verde/ámbar/rojo con texto/icono. Auth usa árbol expandible, verde Signed, rojo Missing signature y neutro Unavailable con evidencia y alternativa textual. Confirmación de TTL muestra red, cuenta, pagador, coste y objetivo antes de firmar en Testnet/Mainnet; gasless exige patrocinio aceptado y cero XLM del usuario.

## Identidad de componentes · ajuste del usuario 2026-12-04

El dashboard cambia la disposición y conserva la estética Pulse: campos y CTA en píldora, botón Check TTL negro con flecha en círculo blanco, tarjetas de 20–24 px de radio, segunda tarjeta TTL gris, métricas de 52–64 px, títulos de tarjetas de 17–19 px y etiquetas monoespaciadas. Los h1 siguen compactos (24–28 px). Estas reglas sustituyen los radios pequeños anteriores; la jerarquía grande se reserva para cifras útiles.
