# M1-15 · Scope of Work / Soon

Comprobación local del 2026-12-04. Referencia visual inspeccionada antes de editar: `design-refs/stellar-lab-dashboard.png`; se conservaron shell, tarjetas Pulse y títulos compactos.

- `/watchlist` y `/events` son rutas reales del shell. Sus enlaces del sidebar muestran el badge exacto `Scope of Work / Soon`; sus nombres accesibles conservan esa información cuando el sidebar se estrecha en móvil.
- Watchlist explica contratos/wallets por red, guardar frente a activar alertas, TTL WASM/instancia, fallos, actividad y entregas por Webhook, Telegram y Discord. Distingue TTL de contratos frente a actividad de wallets.
- Events explica `getEvents`, paginación/cobertura, ScVal → JSON, WASM Spec, XDR y enteros exactos, además de API abierta sin pago, wallet ni login.
- Ambas páginas identifican servicios futuros sin actividad actual. Se observaron cero botones, inputs o selects dentro de `main`; solo enlaces hacia herramientas actuales y documentación.
- Escritorio 1366 × 768: `clientWidth = scrollWidth = 1366`, h1 28 px, sidebar 240 px. Móvil 360 × 768: `clientWidth = scrollWidth = 345` (scrollbar vertical), h1 24 px, navegación 64 px. Sin overflow horizontal global en ambas rutas. El pie de enlaces se ajusta a varias líneas con separación visible.
- Teclado a 360 px: Tab alcanza Watchlist, Tab alcanza Events, Enter abre `/events`; Shift+Tab vuelve a Watchlist y Enter abre `/watchlist`. Foco `:focus-visible` con outline sólido de 2 px, `rgb(163, 67, 32)`.
- Overview conserva las tarjetas futuras con el badge exacto y sustituye el texto histórico de Mainnet por `TTL renewal is awaiting verification.`, acorde con la aceptación de renovación todavía pendiente.

## Reproducción y artefactos

Con el servidor web en `http://localhost:3000`, ejecutar Playwright CLI de la caché instalada:

```powershell
New-Item -ItemType Directory -Force output/playwright | Out-Null
& 'C:\Program Files\nodejs\npx.cmd' --offline --yes --package '@playwright/cli' playwright-cli --session soon open http://localhost:3000/watchlist --headed
& 'C:\Program Files\nodejs\npx.cmd' --offline --yes --package '@playwright/cli' playwright-cli --session soon run-code --filename scripts/verify-soon-ui.cjs
& 'C:\Program Files\nodejs\npx.cmd' --offline --yes --package '@playwright/cli' playwright-cli --session soon eval 'window.__m1_15'
```

Medidas y secuencia de foco: [m1-15-soon.json](m1-15-soon.json). Capturas inspeccionadas: `output/playwright/m1-15-watchlist-desktop.png`, `m1-15-watchlist-mobile.png`, `m1-15-events-desktop.png`, `m1-15-events-mobile.png` y `m1-15-mobile-keyboard-focus.png`.

ESLint focal, Prettier y `git diff --check` pasaron para `workspace.tsx`, `page.tsx`, `watchlist/page.tsx`, `events/page.tsx` y `globals.css` (CSS comprobado con Prettier/diff). El build global queda bajo coordinación del agente principal para evitar competir con el servidor de la sesión.

## Clientes IDE · comprobación separada

Solo se comprobaron ubicaciones de ejecutables y nombres de paquetes Appx, sin leer ni modificar configuraciones externas. Se encontró `C:\Users\carlo\AppData\Local\Programs\cursor\Cursor.exe`. No se detectó Claude Desktop en `AppData\Local\AnthropicClaude\claude.exe`, `AppData\Local\Programs\Claude\Claude.exe` ni mediante `Get-AppxPackage -Name '*Claude*'`. Esta búsqueda limitada no demuestra ausencia absoluta ni ejecución real de herramientas MCP. La aceptación en ambos clientes sigue pendiente en G9.
