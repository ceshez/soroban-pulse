# UI-03 · desplegable de autorización uniforme · 2026-12-05

Se sustituyó el `<select>` nativo de `Simulation authorization` en `/debugger` por `PillSelect`, que reutiliza las clases visuales del selector Testnet/Mainnet: trigger en píldora, punto, chevron, menú y marca de opción activa. La selección sigue llamando a `changeMode`, que invalida el reporte anterior. El cambio se limita al frontend.

En navegador con la aplicación de desarrollo `http://localhost:3001/debugger` se inspeccionó el menú abierto junto al selector de red. Ratón: `Record` se seleccionó y cambió la ayuda contextual. Teclado: ArrowDown movió el foco entre opciones y Enter seleccionó `Record non-root`; Escape cierra y devuelve el foco al trigger. Clic exterior cierra el menú por el manejador `pointerdown`. En viewport de 360 px el menú quedó dentro del ancho visible: `innerWidth=360`, ancho documental `345`, menú x=95 a 314; no hubo overflow horizontal. Se restauró el viewport al terminar.

Verificación final tras la edición: `npm run build`, `npm run typecheck`, `npm run lint`, `npm run format:check` y `git diff --check` pasan. No se añadió una prueba automatizada que duplique la implementación para este ajuste visual reversible. El servidor de desarrollo se detuvo y `next-env.d.ts` quedó sin cambios.
