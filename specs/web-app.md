# Web pública · Experiencia M1

## Diferencial frente a Stellar Lab

Pulse es un workspace de diagnóstico y mantenimiento con contexto de red y ledger, no una consola de conversión XDR. Una entrada produce una lectura con red, ledger, explicación y siguiente acción: errores de `simulateTransaction` traducidos a decisiones concretas, TTL de WASM e instancia con extensión directa, y el mismo resultado consultable desde el IDE por `apps/mcp-server`. La futura watchlist de contratos/wallets, las alertas y el Event Decoder comparten los contratos del [core](core-sdk.md#interfaces-extensibles--m2-y-m3); su ejecución pertenece a M2/M3. La composición y los estados se definen en [diseño funcional](design.md) y [guía visual](ui-design.md).

**Fase 1 · M1:** TTL & Rent Guard, Simulation Debugger, MCP nativo y acceso Cavos Embedded + Gasless con Stellar Wallets Kit secundario, funcionales en Testnet/Mainnet. **Fase 2 · M2/M3:** Event Explorer y Watchlist & Alerts post-hackathon; M1 prepara interfaces y navegación informativa. El requisito de Mainnet sustituye la anterior restricción de renovación a Testnet; no describe capacidad ya comprobada.

## Overview

La ruta `/` muestra el dashboard definido en [design.md](design.md#overview-y-rutas), buscador universal, cuatro tarjetas de herramientas y tres tarjetas futuras con Soon. El layout global comparte barra de red/conexión y sidebar. TTL vive en `/ttl`; las URLs de preview antiguas redirigen a rutas reales.

El sidebar muestra `Watchlist & Alerts` en `/watchlist` y `Event Explorer` en `/events`, ambos con badge `Scope of Work / Soon` y rutas reales dentro del shell. Sus páginas explican vigilancia TTL/fallos con Webhook, Telegram y Discord, o eventos ScVal → JSON con WASM Spec y API abierta sin muro de pago. No ofrecen activación, suscripción ni indexación funcional en M1. La renovación automática es alcance posterior separado de estas dos capacidades.

## TTL Guard

La ruta `/ttl` abre en Testnet con campo `Contract ID`, selector de red, acción `Check TTL`, dos ejemplos vivos de Testnet y acceso visible a `Debugger`. Al pegar un Contract ID válido se consulta automáticamente WASM e instancia en la red seleccionada, sin login ni otro clic; `Check TTL` permite repetir la lectura. Debounce y cancelación/invalidación evitan consultas duplicadas y respuestas tardías. Seleccionar un ejemplo carga su ID y consulta el ledger actual. Preparar un contrato inicialmente saludable y otro inicialmente en riesgo. El estado que se muestra procede de la lectura actual. El panel de trabajo es compacto: al completar la consulta, el resumen y comienzo de las tarjetas son visibles en una ventana de 1366 × 768 px sin scroll manual.

El resultado muestra la red, el contrato que se consultó, el ledger observado y las filas independientes de `ContractCode` WASM y `ContractData` Instance, con `liveUntilLedgerSeq` exacto y días/horas restantes estimados por core. El semáforo `Healthy` verde, `At risk` ámbar y `Critical` rojo lleva texto/icono; `Unavailable`/`Not applicable` no son salud verde. Un caso grabado opcional reproduce el escenario en riesgo con etiqueta `Recorded example`, red y ledger de captura. Solo resultados vivos permiten renovar en la red seleccionada. Cada tarjeta elegible muestra `Extend TTL` y selector `+30 days` / `+90 days`; `At risk` y crítico destacan esa acción. “En 1 clic” significa iniciar desde esa tarjeta sin construir footprint/XDR manualmente; se conservan cotización, consentimiento y firma. Al cambiar red o entrada, invalidar resultados y cotizaciones anteriores, incluidas respuestas tardías.

## Conexión dual

El header, arriba a la derecha, muestra `Continue with email / Google · No wallet` como acción principal de Cavos y `Connect wallet` como acción secundaria de Stellar Wallets Kit. La segunda ofrece Freighter, LOBSTR, xBull y Albedo; si una wallet no puede usarse, explicar su disponibilidad. La primera genera o recupera una cuenta nativa Stellar sin seed phrase; comprobar Google y email por separado y activación/reservas para una cuenta nueva sin XLM del usuario. Ambas vías muestran la cuenta pública y red tras conectar. Consultas y simulaciones no exigen conexión; conectar no autoriza una firma ni implica patrocinio. Fijar versiones y comprobar conexión/firma por proveedor en ambas redes antes de prometer cobertura. [Stellar Wallets Kit](https://github.com/Creit-Tech/Stellar-Wallets-Kit) · [Cavos Kit](https://github.com/cavos-labs/kit)

## Renovación con Cavos

1. Desde `Extend TTL` en la tarjeta, cotizar el plazo elegido (`+30 days` o `+90 days`) con las entradas pertinentes. Mostrar objetivo por entrada, costo estimado en XLM, comisión de recursos, inclusión y total estimado; renta separada solo si el RPC la atribuye. Si el objetivo ya está cubierto, explicar `already_at_target` en la misma vista.
2. Al renovar, usar la cuenta Cavos o wallet conectada y cotizar de nuevo con esa cuenta y plazo. Mostrar red seleccionada, cuenta, objetivo por entrada y quién pagará; Mainnet exige confirmación explícita del gasto real y pagador. Si cambian red, cuenta, proveedor, plazo, importe o entradas antes de firmar, invalidar la preparación y exigir nueva confirmación.
3. Con Cavos, solicitar patrocinio de inclusión y recursos/renta para la preparación vigente y presentar `Gasless` solo tras aceptación. El usuario nuevo debe completar el recorrido sin adquirir XLM ni financiar reservas. Si se rechaza, mostrar motivo disponible y `Pay with test XLM` en Testnet o `Pay with XLM` en Mainnet con importe y cuenta; esa alternativa exige consentimiento separado y no acredita el requisito gasless. Con Stellar Wallets Kit, mostrar el cargo a la cuenta de la wallet y pedir su firma del envelope de esa red. Cancelar termina el flujo. Un resultado de envío ambiguo se comprueba mediante el hash antes de ofrecer otro envío.
4. Enviar la transacción real `ExtendFootprintTTLOp` preparada por backend. Mostrar hash y estado pendiente tras el envío. Confirmar en la red seleccionada y releer las entradas. Presentar TTL anterior y posterior por fila. Si se confirmó el envío y falló la relectura, mantener el hash y ofrecer repetir la lectura. [Core](core-sdk.md) · [Cavos Kit](https://github.com/cavos-labs/kit)

## Debugger

La ruta `/debugger` ofrece entradas `XDR` y `Transaction hash`, selector de red y un ejemplo reproducible de fallo. Con hash, consultar el resultado registrado en su ledger y ofrecer `Simulate against current state` si existe un envelope compatible. Con XDR, mostrar el resultado de simulación y su ledger. Cuando existan ambos informes, conservar su origen y ledger visibles. Si el RPC no encuentra el hash, permitir pegar el XDR.

Presentar primero el resultado o el error con explicación accionable en inglés y código técnico. Para `HostError`, fallo de `require_auth`, límite de presupuesto o almacenamiento, explicar qué evidencia lo señala y qué puede intentar el desarrollador; si la causa exacta no consta, expresarlo. Después, cuatro tarjetas interactivas con datos del core:

- `Authorization`: árbol visual expandible de `SorobanAuthorizedInvocation` por dirección `G…`/`C…`, función exacta y badges verdes `Signed`, rojos `Missing signature` o neutros `Unavailable`, siempre con texto/icono y evidencia. Distinguir firma del envelope de credencial Soroban y autorización de contrato; modo `record` no prueba una firma válida. En `C…`, explicar autorización validada por el contrato. No confundir árbol requerido con ejecución observada.
- `Observed calls`: árbol de llamadas anidadas respaldado por eventos diagnósticos, con argumentos decodificados al abrir un nodo; si no hay relación padre/hijo comprobable, mostrar secuencia o `Unavailable` etiquetada.
- `Footprint`: dos columnas `Read-only`/`Read-write`, claves de ledger, conteo y tamaño serializado en bytes cuando sea calculable.
- `Resources`: barras para CPU y RAM solo cuando hay consumo y límite comparables, y barra segmentada del fee total estimado en XLM por recursos/inclusión cuando existe desglose; presupuesto sin consumo se etiqueta como tal y la barra de fee no implica un máximo ficticio.

Cada tarjeta conserva origen y ledger, muestra `Unavailable` con motivo para campos ausentes y mantiene el XDR original accesible. La consulta de eventos por contrato en la web corresponde a [M2](future-roadmap.md).

## Aceptación desde una URL pública

- Pegar un Contract ID válido en ambas redes: lectura automática de ambas claves, semáforo y estimación días/horas cuando haya cadencia. Abrir el caso grabado y comprobar que muestra procedencia y carece de acciones de firma.
- Completar extensiones de `+30 days` y `+90 days` por cada red, con coste previo, hash confirmado y TTL antes/después. Ejercitar login Google/email, cuenta Cavos nueva sin XLM con extensión patrocinada real, rechazo de patrocinio, pago alternativo con consentimiento, firma por los proveedores Kit y cancelación. Ninguna vía pagada o captura sustituye la prueba gasless; si falta, `G3` no cierra. Comprobar `already_at_target`.
- Inspeccionar XDR exitoso, fallos auth/presupuesto/almacenamiento y hash retenido. Comparar árbol de auth, llamadas anidadas, verde/rojo y estados parciales con evidencia core. Ante entrada inválida, timeout o hash ausente, conservar la entrada y ofrecer una acción pertinente. Probar teclado y móvil según la [guía de UI](ui-design.md).
- Abrir desde el sidebar `/watchlist` y `/events`, verificar badge `Scope of Work / Soon` y contenido Fase 2; no hay controles que afirmen servicios activos. Verificar configuración copiable de Claude Desktop y Cursor en `/mcp` y herramientas reales según [MCP](mcp-server.md).

## Configuración MCP

`/mcp` consume los contratos de las herramientas M1-09/10, con configuración copiable para Claude Desktop y Cursor, RPC de ambas redes y ruta absoluta de ejemplo que el usuario debe reemplazar. M1-17 actualiza esta superficie tras implementar las herramientas: ejemplos de TTL y depuración XDR/hash, límites de solo lectura y estado de aceptación real G9 visibles. Confirmar copia solo cuando el portapapeles responde y mostrar error recuperable si falla. Mantener shell, móvil y teclado.
