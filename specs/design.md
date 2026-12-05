# Dashboard de desarrollador · estándar único

Referencia funcional: [stellar-lab-dashboard.png](../design-refs/stellar-lab-dashboard.png). Se conserva la paleta clara, bordes finos y tipografía limpia de [UI](ui-design.md). Todos los textos de producto se escriben en inglés.

## Workspace visible sin scroll inicial

Barra superior fija de aproximadamente 56 px: logo Soroban Pulse y badge beta a la izquierda; selector Testnet/Mainnet, Continue without wallet (Cavos) principal y Connect wallet (Stellar Wallets Kit) secundario a la derecha. Sidebar fijo de 240 px colapsable: Overview, TTL & Rent Guard, XDR & Simulation Debugger, XDR Tools, Watchlist & Alerts (/watchlist), Event Explorer (/events), ambos con badge Scope of Work / Soon. Al pie: MCP Server Setup, Documentation y GitHub. h1 máximo 28 px, paneles densos, sin escenas decorativas. En 1366 × 768, entrada y resumen de resultados visibles sin scroll manual; detalle largo en paneles desplazables. En 360 px no hay overflow global.

## Overview y rutas

/ es Overview: buscador universal Contract ID o Transaction XDR, con validación y envío a /ttl o /debugger conservando red/entrada. Ejemplos: Healthy contract (lectura actual), At-risk contract (Recorded si no hay fixture vivo) y Failed auth transaction (identificar fixture). Grid de cuatro herramientas: TTL & Rent Guard, Simulation Debugger, MCP Server (AI / IDE), XDR Inspector. Las tarjetas reutilizan el icono de su ruta correspondiente en el sidebar; MCP Server comparte su icono de servidor con MCP Server Setup. Los iconos de MCP y Documentation usan trazo de 1.6 px; GitHub conserva su marca rellena. Overview mantiene una casa con un poco más de peso visual. Grid Explorar & Monitorear: Watchlist & Alerts, Event Explorer y Auto-Renew Relayer con Scope of Work / Soon; los dos primeros son Fase 2/M3 y M2; renovación automática queda posterior.

/ttl y /debugger usan el mismo shell global, formularios compactos y acciones conectadas a core. /xdr convierte envelope XDR a JSON legible, permite reconstrucción desde JSON y comparación; una entrada inválida conserva texto y muestra error. /mcp contiene configuración copiable para Claude Desktop/Cursor. Los enlaces futuros explican alcance y nunca simulan funciones activas.

## Identidad dual en el encabezado

Cavos usa cuenta embebida Stellar con email/Google y configuración de app real. Stellar Wallets Kit ofrece Freighter, LOBSTR, xBull y Albedo. Conectar no firma. Cambiar cuenta/red/proveedor invalida preparaciones; gasless solo se afirma tras patrocinio aceptado. Si faltan credenciales, mostrar configuración requerida sin fingir conexión. La Fase 1 exige lectura, simulación y renovación Testnet/Mainnet; Mainnet confirma red/coste/pagador. La cuenta Cavos nueva debe poder activarse y extender sin XLM propio mediante patrocinio; fallback pagado no cumple gasless.

## Tarjetas TTL con acción directa

Cada tarjeta viva de `Instance storage` y `WASM` muestra `liveUntilLedgerSeq`, ledgers restantes, días/horas estimados si existen y semáforo verde Healthy/ámbar At risk/rojo Critical con texto e icono. Pegar un Contract ID válido consulta automáticamente ambas claves; Check TTL repite. En ambas redes, las entradas elegibles muestran `Extend TTL` dentro de la tarjeta, con selector rápido `+30 days` / `+90 days`. El estado `At risk` o crítico da prioridad visual a esa acción, sin ocultarla en un menú. La elección abre una cotización real de `ExtendFootprintTTL` con objetivo por clave, fee de inclusión, fee de recursos, renta atribuible si existe y total estimado en XLM antes de confirmar. La confirmación muestra pagador y proveedor de firma. `already_at_target`, una clave no aplicable y una lectura grabada no presentan una acción ejecutable. Tras confirmar, mostrar hash, estado de red y TTL antes/después de la relectura.

## Cuatro tarjetas del Debugger

Las cuatro tarjetas consumen el informe serializable de `packages/core`; ninguna cifra o dirección se inventa para llenar espacio. Cada tarjeta mantiene origen (`Current simulation` o `Recorded transaction`), red y ledger del informe al que pertenece.

| Tarjeta | Contenido e interacción |
|---|---|
| `Authorization` | Árbol expandible de autorización por direcciones `G…`/`C…`, credencial, función exacta y badge verde `Signed`, rojo `Missing signature` o neutro `Unavailable`, con icono/texto y evidencia de validación. Mostrar modo record/enforce y distinguir firma envelope, credencial Soroban y autorización de contrato. No inferir `Signed` por la sola presencia de una entrada de auth. |
| `Observed calls` | Árbol expandible `Contract A → invoke(function) → Contract B` cuando los eventos diagnósticos permiten reconstruir padre/hijo; cada nodo abre argumentos decodificados y XDR original copiable. Si solo se observa una secuencia o un árbol de autorización, indicar esa limitación sin presentarlo como llamadas ejecutadas. |
| `Footprint` | Dos columnas `Read-only` y `Read-write` con claves de ledger decodificadas, XDR copiable, número de claves y tamaño serializado en bytes cuando se pueda medir; peso/renta de red solo si el RPC lo informa. No llamar al tamaño de claves coste de renta. |
| `Resources` | Barras etiquetadas para instrucciones CPU y RAM solo con consumo y límite comparables; si solo hay presupuesto, rotularlo como presupuesto sin porcentaje de consumo. Mostrar fee total estimado en XLM con barra segmentada por recursos e inclusión cuando ambos importes existen; la barra representa composición del total, no avance hacia un máximo inventado. |

Los paneles admiten datos parciales: `Unavailable` con motivo, jamás cero implícito. Una explicación humana precede al código bruto en `HostError`, autorización fallida y límite de presupuesto o almacenamiento; el código y la evidencia RPC quedan accesibles. El árbol, los badges y las barras se recorren con teclado y tienen alternativa textual.

## Verificación visual y de interacción

- Verificar 1366 × 768 px tras pegar ID/XDR, 360 px sin scroll horizontal global, zoom 200 %, Tab/Mayús+Tab/Enter, foco visible y contraste de 4,5:1.
- Comprobar Cavos/Kit con Testnet/Mainnet, Google/email, cuenta nueva sin XLM propio y gasless real, rechazo de firma, red incompatible, patrocinio aceptado/rechazado y cotización invalidada.
- Comprobar `+30 days` y `+90 days`, coste previo, hash confirmado y relectura de WASM/instancia. Un mock no acredita firma o extensión real.
- Comprobar un informe completo y uno parcial para cada tarjeta; el contenido visible debe concordar con el objeto del core y conservar origen/ledger.

## Identidad de componentes · ajuste del usuario 2026-12-04

El dashboard cambia la disposición y conserva la estética Pulse: campos y CTA en píldora, botón Check TTL negro con flecha en círculo blanco, tarjetas de 20–24 px de radio, segunda tarjeta TTL gris, métricas de 52–64 px, títulos de tarjetas de 17–19 px y etiquetas monoespaciadas. Los h1 siguen compactos (24–28 px). Estas reglas sustituyen los radios pequeños anteriores; la jerarquía grande se reserva para cifras útiles.
