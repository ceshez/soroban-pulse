# Web pública · Experiencia M1

## TTL Guard

La ruta `/` abre en Testnet con campo `Contract ID`, selector de red, acción `Check TTL`, dos ejemplos vivos de Testnet y acceso visible a `Debugger`. La consulta funciona sin cuenta. Seleccionar un ejemplo carga su ID y consulta el ledger actual. Preparar un contrato inicialmente saludable y otro inicialmente en riesgo. El estado que se muestra procede de la lectura actual.

El resultado muestra la red, el contrato que se consultó, el ledger observado y las filas independientes de WASM e instancia. Un caso grabado opcional reproduce el escenario en riesgo con etiqueta `Recorded example`, red y ledger de captura. Solo los resultados vivos de Testnet permiten iniciar una renovación. Al cambiar red o entrada, invalidar resultados y cotizaciones anteriores, incluidas respuestas tardías.

## Renovación con Cavos

1. Mostrar las entradas a extender, el objetivo aproximado de 30 días y el costo estimado en XLM. Distinguir comisión de recursos, inclusión y total estimado. Si el objetivo ya está cubierto, explicar el resultado en la misma vista.
2. Al renovar, ofrecer acceso a Cavos mediante Google o correo. Cotizar de nuevo con la cuenta real. Mostrar red, cuenta, objetivo por entrada y quién pagará. Si cambian importe o entradas antes de firmar, presentar la preparación actualizada para confirmar.
3. Intentar patrocinio. Si Cavos lo rechaza, mostrar el motivo disponible y la nueva acción `Pay with test XLM` con importe y cuenta. Cancelar termina el flujo. Un resultado de envío ambiguo se comprueba mediante el hash antes de ofrecer otro envío.
4. Mostrar hash y estado pendiente tras el envío. Confirmar en Testnet y releer las entradas. Presentar TTL anterior y posterior por fila. Si se confirmó el envío y falló la relectura, mantener el hash y ofrecer repetir la lectura. [Core](core-sdk.md) · [Cavos Kit](https://github.com/cavos-labs/kit)

## Debugger

La ruta `/debugger` ofrece entradas `XDR` y `Transaction hash`, selector de red y un ejemplo reproducible de fallo. Con hash, consultar el resultado registrado en su ledger y ofrecer `Simulate against current state` si existe un envelope compatible. Con XDR, mostrar el resultado de simulación y su ledger. Cuando existan ambos informes, conservar su origen y ledger visibles. Si el RPC no encuentra el hash, permitir pegar el XDR.

Presentar primero el resultado o el error con explicación en inglés y código técnico. Después, mostrar autorizaciones agrupadas por credencial, llamadas observadas, footprint por acceso y métricas con unidades. Un dato ausente muestra `Unavailable`. La consulta de eventos por contrato en la web corresponde a [M2](future-roadmap.md).

## Aceptación desde una URL pública

- Consultar sin login en ambas redes. En Mainnet las operaciones de envío quedan rechazadas también en el servidor. Abrir el caso grabado y comprobar que muestra la procedencia y carece de acciones de firma.
- Completar una extensión Testnet y comparar lecturas. Ejercitar aceptación del pago alternativo y cancelación tras rechazo del patrocinio. Comprobar el caso donde ambas entradas ya alcanzan el objetivo.
- Inspeccionar un XDR exitoso, un fallo de autorización y un hash retenido. Ante entrada inválida, timeout o hash ausente, conservar la entrada y ofrecer una acción pertinente. Probar navegación por teclado y pantalla móvil según la [guía de UI](ui-design.md).
