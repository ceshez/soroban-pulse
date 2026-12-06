# Soroban Pulse

Herramienta de desarrollo para inspeccionar el estado y las transacciones de contratos Stellar/Soroban. Escribe las specs en español y los textos del producto, errores públicos y descripciones MCP en inglés.

## Al abrir una sesión

1. Lee primero [state.md](state.md), antes de cualquier implementación. Identifica la fase, el ticket, sus dependencias, responsable y criterio de cierre. No empieces un ticket cuyas dependencias estén pendientes ni presupongas que las specs ya están aprobadas.
2. Lee el relevo de [memoria](docs/memory.md), el resultado perseguido en [milestones](milestones.md) y el [plan de implementación](docs/implementation-plan.md).
3. Abre la spec del área que vas a tocar. La arquitectura define los límites compartidos. Cada spec es la fuente de decisiones de su área.
4. Reserva y cierra el ticket siguiendo el protocolo de `state.md`. Para retomar o entregar una sesión, usa los [comandos de chat](docs/commands.md). Registra evidencia reproducible antes de declarar un resultado alcanzado.

Para crear o revisar el plan usa [`pulse-plan`](.agents/skills/pulse-plan/SKILL.md); para ejecutar un ticket, [`pulse-implement`](.agents/skills/pulse-implement/SKILL.md); para revisar su código, [`pulse-review`](.agents/skills/pulse-review/SKILL.md). Cada ticket entrega una capacidad observable en una sola superficie: backend, frontend o MCP. El frontend exige la spec de UI y las imágenes de referencia indicadas en `state.md`.

| Trabajo | Lectura |
|---|---|
| Límites de paquetes, redes y firma | [Arquitectura](specs/architecture.md) |
| TTL, simulación, XDR e interfaces compartidas | [Core SDK](specs/core-sdk.md) |
| Recorridos del usuario y aceptación web | [Web](specs/web-app.md) y [diseño de UI](specs/ui-design.md) |
| Herramientas de IDE y transporte | [MCP Server](specs/mcp-server.md) |
| Indexación, vigilancia y alcance posterior | [Roadmap](specs/future-roadmap.md) |

## Pruebas que realiza el usuario

El usuario realiza manualmente el login, la activación de cuentas, la firma y las pruebas que consuman recursos o puedan gastar fondos (incluidos envíos en Testnet/Mainnet). El agente puede preparar código, configuración, fixtures y comprobaciones locales sin firma ni envío. Cuando una prueba manual sea necesaria, descríbela en el mensaje al usuario con la página y red, pasos exactos, coste/pagador si aplica, resultado esperado y evidencia que debe compartir sin credenciales, seed phrases ni códigos de acceso. Mantén el ticket o puerta pendiente/bloqueado hasta recibir evidencia del resultado; no infieras éxito por abrir un modal o por una simulación.

Para OAuth Cavos, verifica que el `redirect_uri` completo que envía el SDK esté registrado en la app y el entorno Cavos correctos. El origen solo (`http://localhost:3000`) puede no bastar si el SDK envía una ruta como `http://localhost:3000/mcp`. Si Cavos responde `redirect_uri is not registered for this app`, informa la URL exacta que debe añadirse y pide al usuario que repita el login; no marques `G2` como superada.

Consulta [la referencia Cavos](docs/references/cavos.md) antes de diagnosticar futuros errores de autenticación, vault, firma o relayer. Contrasta sus notas con la [documentación completa vigente](https://docs.cavos.xyz/llms-full.txt) y la versión fijada de `@cavos/kit`; no infieras soporte de renovación TTL por una descripción general de Soroban.

<!-- codebase-memory-mcp:start -->
## Descubrimiento de código

Prioriza el grafo de codebase-memory-mcp. Identifica el proyecto con `list_projects`; si aún no está indexado y necesitas descubrir código, ejecuta `index_repository` sobre la raíz. Para explorar, usa este orden según la pregunta:

1. `search_graph` encuentra funciones, clases, rutas y variables por patrón.
2. `trace_path` recorre llamadas entrantes o salientes.
3. `get_code_snippet` lee la definición concreta de un símbolo.
4. `query_graph` permite consultas Cypher sobre relaciones.
5. `get_architecture` ofrece una vista global.

Usa `rg` o búsqueda de archivos para literales, mensajes de error, configuración y documentos, o si el grafo resulta insuficiente. Consulta [herramientas](docs/tools.md) para ver ejemplos y disponibilidad.
<!-- codebase-memory-mcp:end -->

## Estándar único de interfaz

Dashboard técnico de Stellar Lab según specs/design.md y design-refs/stellar-lab-dashboard.png: top bar 56 px, sidebar 240 px, h1 de 24–28 px. / es Overview; /ttl es TTL Guard. Toda UI debe usar el shell global y rutas reales. Se prohíben titulares gigantes y escenas decorativas que retrasen los datos.

## Identidad de componentes · ajuste del usuario 2026-12-04

El dashboard cambia la disposición y conserva la estética Pulse: campos y CTA en píldora, botón Check TTL negro con flecha en círculo blanco, tarjetas de 20–24 px de radio, segunda tarjeta TTL gris, métricas de 52–64 px, títulos de tarjetas de 17–19 px y etiquetas monoespaciadas. Los h1 siguen compactos (24–28 px). Estas reglas sustituyen los radios pequeños anteriores; la jerarquía grande se reserva para cifras útiles.
