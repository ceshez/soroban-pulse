# M1-08 · depuración XDR/hash · frontend

Verificado el **2026-12-05, America/Costa_Rica**, en Chromium mediante Playwright CLI, con el servidor local en `http://localhost:3000/debugger`. Frontend consume el contrato M1-07 cerrado. No se modificaron core, API ni MCP; no se firmaron ni enviaron transacciones.

## Capacidad entregada

`apps/web/app/debugger/page.tsx`, `debugger.module.css` y `examples.ts` ofrecen entradas XDR/hash, modos enforce/record explícitos, diagnóstico humano con acción antes del detalle técnico y cuatro tarjetas con procedencia/red/ledger por informe:

- Authorization: credencial G/C, estado Signed/Missing signature/Unavailable con icono/texto, alcance y evidencia; árbol autorizado separado de llamadas y firmas del envelope. Record indica que no verifica firmas.
- Observed calls: árbol o secuencia parcial según core, argumentos decodificados y XDR copiable, sin inventar relaciones padre/hijo.
- Footprint: read-only/read-write, claves decodificadas y XDR, conteo/bytes serializados y nota que los distingue de renta.
- Resources: presupuesto frente a consumo; ausencias explicadas. Fees se convierten de stroops a XLM con BigInt, sin perder precisión; composición solo cuando existen los importes. CPU/RAM ausentes no generan porcentajes ni barras ficticias.

El hash consulta historial retenido una sola vez. La simulación actual requiere el botón explícito y conserva el informe histórico para alternar ambos orígenes. Al iniciar una resimulación se selecciona el histórico retenido hasta recibir la respuesta; un fallo de consulta no lo deja inaccesible. Cambiar entrada, red o modo cancela/invalida la respuesta anterior. Errores conservan los valores; las dos entradas sobreviven al cambio de tab.

La revisión detectó que el ejemplo de descubrimiento tenía un expiration ledger fijo ya vencido. Se sustituyó por una aprobación de importe cero y expiration cero, comprobada por simulación en ambas redes; así el ejemplo sigue descubriendo auth al avanzar los ledgers. Las entradas son envelopes sin firmar y cada selección consulta el RPC.

## Recorrido real en navegador

Captura estructurada: [m1-08-debugger-ui.json](m1-08-debugger-ui.json), sección `live`. Script y salida completa: `scripts/verify-debugger-ui-live.mjs` y `m1-08-live.log`.

| Red/caso | Ledger | Observación |
|---|---:|---|
| Testnet · fallo de autorización enforce | 6091040 | HTTP 200, outcome failed, categoría auth y acción útil; recursos/footprint ausentes con motivo |
| Testnet · descubrir autorización record | 6091041 | HTTP 200, success, G con Missing signature/unverified; cuatro claves, RAM ausente |
| Mainnet · fallo de autorización enforce | 65838542 | HTTP 200, failed/auth |
| Mainnet · descubrir autorización record | 65838542 | HTTP 200, success; G Missing signature, ninguna auth Signed |
| Testnet · hash retenido | 6081603 | Recorded transaction, success; una petición history, sin simulación automática |
| Testnet · botón de simulación actual | 6091042 | Current simulation, failed/storage; histórico retenido y selector de ambos informes |

Hash: `db8e873f5df827bd507c4a353e65ff78e5be814519d15c1162bdc2081c55fefe`. No se realizó un envío Mainnet.

## Fixtures de renderizado e invalidación

`scripts/verify-debugger-ui-fixtures.mjs` intercepta exclusivamente la respuesta del navegador para cubrir estados que no se atribuyen a una ejecución real. La propia explicación visible dice Controlled UI fixture. Su salida está en `m1-08-ui-fixture.log` y en el JSON, sección `fixtures`.

Pasaron Signed G/C, Missing signature/Unavailable, autorización anidada, llamadas anidadas separadas, argumentos con entero `9007199254740993`, copia confirmada, fee grande exacto `900719925474.0993100 XLM`, presupuesto sin consumo, RAM ausente, secuencia parcial sin profundidad inventada, footprint/fees ausentes sin cero implícito, ausencia de barra para fees parciales y éxito condicionado a restauración sin inventar fallo. Respuestas demoradas tras cambiar entrada o red no repueblan el informe. Un 502 controlado muestra el código/error y conserva la entrada.

La regresión añadida por revisión independiente cubre `history → resimulación exitosa → segunda resimulación HTTP 502`: falló antes del arreglo con `Repeated failed simulation hid historical diagnosis` (`output/playwright/m1-08-regression-before.log`) y pasó después. El histórico, su procedencia/ledger, el hash, el error y el botón de reintento permanecen accesibles. Captura inspeccionada: `output/playwright/m1-08-history-after-resimulation-error.png`.

Estos casos prueban presentación y estados UI, no validación criptográfica, aceptación de transacciones, restauración ni firmas reales G/C. La evidencia backend de validación permanece en [M1-07](m1-07-debugger.md).

## Interacción y composición

- 1366 × 768: entrada y resumen visibles sin scroll manual; inicio del diagnóstico a y=538 px, documento 1351/1351 sin overflow.
- 360 px: documento 345/345 sin overflow; controles y árboles se ajustan a una columna. Captura completa inspeccionada.
- Teclado: ArrowRight/Home cambian tabs y foco, Tab llega a XDR y Shift+Tab vuelve al tab; outline nativo auto de 1 px. Enter abre el árbol auth. Errores reales invalid_xdr, invalid_hash y transaction_unavailable preservan entrada y ofrecen mensajes pertinentes. Script/salida: `scripts/verify-debugger-ui-errors-keyboard.mjs` y `output/playwright/m1-08-errors-keyboard.log`.
- Contraste medido por colores computados de badges: Signed 7.33:1, Missing signature 7.48:1 y Unavailable 6.86:1; texto/iconos además del color.
- Zoom: **CSS zoom 2** en 1366 × 768 sin overflow (1351/1351), más viewport 683 × 384 como prueba de reflujo equivalente (668/668). Se inspeccionó la captura ampliada. No se acredita zoom nativo del navegador al 200%; este método equivalente se registra explícitamente.

Capturas inspeccionadas en `output/playwright/`: `m1-08-auth-failure-desktop.png`, `m1-08-record-auth.png`, `m1-08-history-and-simulation.png`, `m1-08-complete-fixture.png`, `m1-08-partial-fixture.png`, `m1-08-mobile-fixture.png` y `m1-08-zoom200.png`. Las dos capturas que dicen fixture no son prueba on-chain.

## Reproducción

Con `npm run dev` activo y RPC configurados para ambas redes:

```powershell
New-Item -ItemType Directory -Force output/playwright | Out-Null
npx --offline --yes --package @playwright/cli playwright-cli -s=ui-final open http://localhost:3000/debugger --headed
npx --offline --yes --package @playwright/cli playwright-cli -s=ui-final run-code --filename scripts/verify-debugger-ui-live.mjs
npx --offline --yes --package @playwright/cli playwright-cli -s=ui-final run-code --filename scripts/verify-debugger-ui-fixtures.mjs
npx --offline --yes --package @playwright/cli playwright-cli -s=ui-final run-code --filename scripts/verify-debugger-ui-errors-keyboard.mjs
npm run typecheck -w @pulse/web
npx --offline eslint apps/web/app/debugger/page.tsx apps/web/app/debugger/examples.ts
npx --offline prettier --check apps/web/app/debugger/page.tsx apps/web/app/debugger/examples.ts apps/web/app/debugger/debugger.module.css
git diff --check -- apps/web/app/debugger
```

Los archivos QA contienen funciones expresión para `playwright-cli --filename`, sin punto y coma final porque el lector CLI los envuelve en paréntesis; Node syntax-check pasa. Typecheck, ESLint, formato de los archivos UI y diff-check pasan. Esta evidencia corresponde a frontend local M1-08; no acredita URL pública, clientes IDE G9 ni aceptación integral G3.
