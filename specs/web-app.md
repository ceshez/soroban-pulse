# Web pública · Experiencia M1

## Diferencial frente a Stellar Lab

Pulse es un workspace de diagnóstico y mantenimiento con contexto de red y ledger, no una consola de conversión XDR. Una entrada produce una lectura con red, ledger, explicación y siguiente acción: errores de `simulateTransaction` traducidos a decisiones concretas, TTL de WASM e instancia con extensión directa, y el mismo resultado consultable desde el IDE por `apps/mcp-server`. La futura watchlist de contratos/wallets, las alertas y el Event Decoder comparten los contratos del [core](core-sdk.md#interfaces-extensibles--m2-y-m3); su ejecución pertenece a M2/M3. La composición y los estados se definen en [diseño funcional](design.md) y [guía visual](ui-design.md).

## Overview

La ruta `/` muestra el dashboard definido en [design.md](design.md#overview-y-rutas), buscador universal, cuatro tarjetas de herramientas y tres tarjetas futuras con Soon. El layout global comparte barra de red/conexión y sidebar. TTL vive en `/ttl`; las URLs de preview antiguas redirigen a rutas reales.

## TTL Guard

La ruta `/ttl` abre en Testnet con campo `Contract ID`, selector de red, acción `Check TTL`, dos ejemplos vivos de Testnet y acceso visible a `Debugger`. La consulta funciona sin cuenta. Seleccionar un ejemplo carga su ID y consulta el ledger actual. Preparar un contrato inicialmente saludable y otro inicialmente en riesgo. El estado que se muestra procede de la lectura actual. El panel de trabajo es compacto: al completar la consulta, el resumen y comienzo de las tarjetas son visibles en una ventana de 1366 × 768 px sin scroll manual.

El resultado muestra la red, el contrato que se consultó, el ledger observado y las filas independientes de WASM e instancia, con `liveUntilLedgerSeq` exacto. Un caso grabado opcional reproduce el escenario en riesgo con etiqueta `Recorded example`, red y ledger de captura. Solo los resultados vivos de Testnet permiten iniciar una renovación. Cada tarjeta elegible muestra `Extend TTL` y selector `+30 days` / `+90 days`; `At risk` y crítico destacan esa acción. Al cambiar red o entrada, invalidar resultados y cotizaciones anteriores, incluidas respuestas tardías.

## Conexión dual

El header, arriba a la derecha, muestra `Continue with email / Google · No wallet` como acción principal de Cavos y `Connect wallet` como acción secundaria de Stellar Wallets Kit. La segunda ofrece Freighter, LOBSTR, xBull y Albedo; si una wallet no puede usarse, explicar su disponibilidad. La primera crea o conecta cuenta embebida sin seed phrase. Ambas vías muestran la cuenta pública y red tras conectar. Consultas y simulaciones no exigen conexión; conectar no autoriza una firma ni implica patrocinio. Fijar la versión del Kit y comprobar conexión/firma por proveedor con una transacción Testnet antes de prometer cobertura. [Stellar Wallets Kit](https://github.com/Creit-Tech/Stellar-Wallets-Kit) · [Cavos Kit](https://github.com/cavos-labs/kit)

## Renovación con Cavos

1. Desde `Extend TTL` en la tarjeta, cotizar el plazo elegido (`+30 days` o `+90 days`) con las entradas pertinentes. Mostrar objetivo por entrada, costo estimado en XLM, comisión de recursos, inclusión y total estimado; renta separada solo si el RPC la atribuye. Si el objetivo ya está cubierto, explicar `already_at_target` en la misma vista.
2. Al renovar, usar la cuenta Cavos o wallet conectada y cotizar de nuevo con esa cuenta y plazo. Mostrar red Testnet, cuenta, objetivo por entrada y quién pagará. Si cambian cuenta, proveedor, plazo, importe o entradas antes de firmar, invalidar la preparación y exigir nueva confirmación.
3. Con Cavos, intentar patrocinio para la preparación vigente y presentar `Gasless` solo tras aceptación. Si se rechaza, mostrar motivo disponible y `Pay with test XLM` con importe y cuenta; esa alternativa exige consentimiento separado. Con Stellar Wallets Kit, mostrar el cargo a la cuenta de la wallet y pedir su firma del envelope Testnet. Cancelar termina el flujo. Un resultado de envío ambiguo se comprueba mediante el hash antes de ofrecer otro envío.
4. Enviar la transacción real `ExtendFootprintTTL` preparada por backend. Mostrar hash y estado pendiente tras el envío. Confirmar en Testnet y releer las entradas. Presentar TTL anterior y posterior por fila. Si se confirmó el envío y falló la relectura, mantener el hash y ofrecer repetir la lectura. [Core](core-sdk.md) · [Cavos Kit](https://github.com/cavos-labs/kit)

## Debugger

La ruta `/debugger` ofrece entradas `XDR` y `Transaction hash`, selector de red y un ejemplo reproducible de fallo. Con hash, consultar el resultado registrado en su ledger y ofrecer `Simulate against current state` si existe un envelope compatible. Con XDR, mostrar el resultado de simulación y su ledger. Cuando existan ambos informes, conservar su origen y ledger visibles. Si el RPC no encuentra el hash, permitir pegar el XDR.

Presentar primero el resultado o el error con explicación accionable en inglés y código técnico. Para `HostError`, fallo de `require_auth` o límite de presupuesto, explicar qué evidencia lo señala y qué puede intentar el desarrollador; si la causa exacta no consta, expresarlo. Después, cuatro tarjetas interactivas con datos del core:

- `Authorization`: direcciones `G…`/`C…`, función exacta y `Signed`, `Missing signature` o `Unavailable` según evidencia de la firma; no confundir autorización requerida con firma comprobada.
- `Observed calls`: árbol de llamadas anidadas respaldado por eventos diagnósticos, con argumentos decodificados al abrir un nodo; si no hay relación padre/hijo comprobable, mostrar secuencia o `Unavailable` etiquetada.
- `Footprint`: dos columnas `Read-only`/`Read-write`, claves de ledger, conteo y tamaño serializado en bytes cuando sea calculable.
- `Resources`: barras para CPU y RAM solo cuando hay consumo y límite comparables, y barra segmentada del fee total estimado en XLM por recursos/inclusión cuando existe desglose; presupuesto sin consumo se etiqueta como tal y la barra de fee no implica un máximo ficticio.

Cada tarjeta conserva origen y ledger, muestra `Unavailable` con motivo para campos ausentes y mantiene el XDR original accesible. La consulta de eventos por contrato en la web corresponde a [M2](future-roadmap.md).

## Aceptación desde una URL pública

- Consultar sin login en ambas redes. En Mainnet las operaciones de envío quedan rechazadas también en el servidor. Abrir el caso grabado y comprobar que muestra la procedencia y carece de acciones de firma.
- Completar extensiones Testnet de `+30 days` y `+90 days` con costo previo y comparar lecturas. Ejercitar Cavos patrocinado/rechazado, pago alternativo con consentimiento, firma por wallet compatible y cancelación. Comprobar el caso donde ambas entradas ya alcanzan el objetivo.
- Inspeccionar un XDR exitoso, un fallo de autorización y un hash retenido. Ante entrada inválida, timeout o hash ausente, conservar la entrada y ofrecer una acción pertinente. Probar navegación por teclado y pantalla móvil según la [guía de UI](ui-design.md).
