# M1-17 · configurar MCP desde la web

Verificado el 2026-12-05, America/Costa_Rica. Superficie exclusiva: `/mcp`, CSS local, script de aceptación y evidencia. M1-09/10 cerrados antes de implementar; no se cambió core, transporte MCP, backend ni configuración de clientes externos.

## Resultado

La página conserva el shell Pulse y ofrece configuración JSON copiable con RPC públicos Testnet/Mainnet y ruta absoluta de ejemplo explícitamente reemplazable. Documenta compilación focal de core/MCP y pasos separados para Claude Desktop y Cursor, combinando la entrada con servidores existentes. Los ejemplos de argumentos corresponden a `check_contract_ttl` y `debug_soroban_xdr` para XDR/hash, con red explícita, placeholder XDR etiquetado, modos record sin validar firmas e historial dependiente de retención y sin resimulación automática. El estado de aceptación real G9 continúa visible como pendiente.

El botón espera la resolución de `navigator.clipboard.writeText` antes de anunciar éxito, se deshabilita durante la espera y muestra error recuperable con reintento/copia manual si el navegador rechaza acceso. La configuración y ejemplos son enfocables y seleccionables con teclado.

## Verificación reproducible

Con el servidor web en `http://localhost:3000`:

```powershell
& 'C:/Program Files/nodejs/npm.cmd' run typecheck -w @pulse/web
node node_modules/eslint/bin/eslint.js apps/web/app/mcp/page.tsx
node node_modules/prettier/bin/prettier.cjs --check apps/web/app/mcp scripts/verify-mcp-setup-ui.mjs
& 'C:/Program Files/nodejs/npx.cmd' --offline --yes --package '@playwright/cli' playwright-cli -s=mcp-ui open http://localhost:3000/mcp --headed
& 'C:/Program Files/nodejs/npx.cmd' --offline --yes --package '@playwright/cli' playwright-cli -s=mcp-ui run-code --filename scripts/verify-mcp-setup-ui.mjs
git diff --check
```

Typecheck, lint y formato focal pasan. El script inicia a 1366 × 768 y navega a `/mcp`; concede permisos al contexto aislado de Chromium para comprobar copia real y compara el JSON del portapapeles con el mostrado, normalizando únicamente CRLF de Windows. Después controla rechazo y resolución pendiente de la API de portapapeles para verificar error, reintento por Enter, estado deshabilitado hasta resolver y éxito posterior. Cambia a 360 × 800 y comprueba ausencia de overflow global y Tab/Shift+Tab hasta el botón. También comprueba argumentos JSON y captura errores JavaScript de página.

Resultados en [m1-17-mcp-setup.json](m1-17-mcp-setup.json): escritorio 1366 px con documento 1351 px y h1 de 28 px; móvil 360 px con documento/body 345 px. Copia nativa exacta, error/espera/reintento y teclado correctos; `pageErrors=[]`. Capturas locales `output/playwright/m1-17-desktop.png` y `m1-17-mobile.png` inspeccionadas: shell común, radios y CTA Pulse, texto legible y código contenido dentro de sus paneles. El 404 de favicon del entorno dev es ajeno a esta página; no hay errores de aplicación durante el recorrido.

La copia y los ejemplos no acreditan conexión ni ejecución dentro de Claude Desktop/Cursor. G9 sigue pendiente; ningún cliente externo fue configurado ni se solicitaron firmas/envíos.

## Fuentes de instrucciones de cliente

Consultadas el 2026-12-05: [guía MCP oficial para servidores locales](https://modelcontextprotocol.io/docs/develop/connect-local-servers) confirma Settings → Developer → Edit Config y reinicio completo de Claude Desktop. La [guía oficial de Cursor](https://cursor.com/guides/coding-agent-mcp) confirma el objeto `mcpServers`, `.cursor/mcp.json` por proyecto y `~/.cursor/mcp.json` global. Estos enlaces están disponibles en la página; no se atribuye una versión de cliente probada sin ejecutar la aceptación G9.
