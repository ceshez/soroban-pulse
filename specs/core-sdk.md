# Core SDK · Contratos observables

Las firmas siguientes describen la interfaz prevista de TypeScript. Un cliente se crea para una red con su RPC inyectado. Cada resultado incluye `network`, origen (`ledger`, `simulation` o `history`) y ledger observado cuando el proveedor lo indica. Importes en stroops se serializan como cadenas decimales; la web formatea XLM. Los valores opcionales ausentes llevan motivo y se presentan como `Unavailable`.

## TTL y extensión · M1

| Operación | Resultado |
|---|---|
| `checkContractTtl(contractId)` | Valida el StrKey tipo contrato, lee la instancia mediante `getLedgerEntries` y resuelve el hash de su ejecutable para leer `ContractCode`. Devuelve filas `instance` y `wasm`, con estado, ledger de lectura, `liveUntilLedgerSeq`, ledgers restantes, días estimados y riesgo cuando corresponda. |
| `quoteExtendTtl(contractId, sourceAccount, durationDays)` | En Testnet, simula la extensión para `durationDays = 30 | 90` con las claves activas que están por debajo del objetivo. Devuelve cuenta, claves, ledger de cotización, objetivo por clave, fee de inclusión, `minResourceFee` y total estimados en stroops. Desglosa renta solo si existe un desglose atribuible. Si ninguna clave califica, devuelve `already_at_target`. |
| `buildExtendTtlTx(contractId, sourceAccount, durationDays)` | Relee TTL, límites y secuencia, vuelve a cotizar el plazo elegido y devuelve la cotización efectiva junto al envelope XDR sin firmar y una referencia de preparación verificable. Ante datos insuficientes para las claves aplicables, devuelve un error accionable antes de preparar el envío. |

- El último ledger vivo es inclusivo. Para entradas activas, la distancia al último ledger vivo es `liveUntilLedgerSeq - observedLedger`. En el último ledger vivo quedan cero ledgers futuros y la entrada aún está activa. Conservar el ledger que acompañó a cada lectura.
- Convertir a días usando la cadencia media de cierre entre dos ledgers recientes de la misma red, indicando que es una estimación. Si la cadencia no está disponible, conservar los conteos en ledgers y marcar la estimación temporal como no disponible. Marcar `At risk` cuando la estimación sea de siete días o menos y `Critical` cuando sea de un día o menos; `Critical` tiene precedencia. Sin cadencia no inferir estas etiquetas temporales.
- El objetivo de renovación equivale aproximadamente a 30 o 90 días desde el ledger actual según la elección. Convertirlo a una **distancia** válida en ledgers, limitada por la configuración vigente de la red; devolver objetivo efectivo y aviso si se recorta al máximo. Pasar esa distancia como `extendTo`. Poner las entradas elegibles en el footprint de solo lectura de una única `ExtendFootprintTTL`. Si falta la cadencia o el límite de red, informar que no se pudo cotizar. La misma preparación sirve para firma Cavos o Stellar Wallets Kit; el core no conoce el proveedor ni custodia claves. El backend valida red, cuenta, operación, plazo y correspondencia del XDR firmado con la preparación antes del envío.
- Una clave omitida por el RPC se distingue de una entrada cuyo archivado se pudo demostrar. Con instancia ausente, la clave WASM puede ser desconocida. Para Stellar Asset Contract la fila WASM indica `Not applicable`. El objetivo se aplica a las entradas pertinentes. [Lectura de entradas](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getLedgerEntries) · [Operaciones de TTL](https://github.com/stellar/stellar-protocol/blob/master/core/cap-0046-12.md)

## Depuración · M1

| Operación | Resultado |
|---|---|
| `simulateEnvelope(envelopeXdr)` | Valida base64 y envelope. M1 depura invocaciones Soroban de una operación `InvokeHostFunction`. Llama a `simulateTransaction` y devuelve `outcome`, `observedLedger`, diagnóstico, autorizaciones, llamadas observables, footprint y recursos disponibles. Identifica operaciones fuera de alcance. |
| `getTransactionByHash(hash)` | Valida los 64 dígitos hexadecimales y consulta `getTransaction` en la red elegida. Devuelve hash, estado registrado, ledger, resultado y envelope recuperado cuando esté disponible. La resimulación requiere una llamada explícita a `simulateEnvelope`. |

El diagnóstico combina código original, explicación determinista en inglés, acción sugerida y evidencia devuelta por el RPC. Clasificar al menos `HostError`, falta o fallo de `require_auth` y límite de presupuesto sin ocultar el código bruto; si no hay evidencia suficiente, devolver causa `unknown`. La explicación no depende de IA externa. Separar árboles de `SorobanAuthorizedInvocation` por credencial de las llamadas observadas en eventos diagnósticos. Por autorización, exponer dirección `G…`/`C…` si se puede decodificar, función exacta y estado `signed`, `missing_signature` o `unavailable` solo con evidencia suficiente; la presencia de auth requerida no prueba una firma. Mostrar el modo de simulación para interpretar el registro de autorizaciones.

Las llamadas observadas se devuelven como nodos con contrato, función, argumentos decodificados, XDR original, orden y relación padre/hijo cuando los eventos diagnósticos la sustentan. Si solo existe una secuencia, conservarla sin inventar profundidad; un árbol de auth nunca sustituye al de ejecución. Cada campo parcial incluye motivo de ausencia.

Separar claves `readOnly` y `readWrite`, conservar su XDR, representación decodificada, conteo y tamaño serializado en bytes cuando se pueda medir. No presentar ese tamaño como peso de renta. Identificar instrucciones presupuestadas como presupuesto y métricas efectivas como consumo solo si existen; exponer RAM, límite comparable, fee de recursos, inclusión y total estimado con unidades y procedencia. No generar porcentaje si falta numerador o denominador. Conservar resultados parciales si se omiten métricas, auth o diagnósticos. Un HostError es un informe válido con `outcome=failed`. XDR malformado, operación no admitida, hash no disponible y RPC inaccesible son errores de consulta distintos con código estable y mensaje en inglés. [Simulación](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/simulateTransaction) · [Historial por hash](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransaction)

## Interfaces extensibles · M2 y M3

| Contrato | Datos y semántica |
|---|---|
| `EventDecoder.decode(rawEvent)` · M2 | Devuelve topics y valor JSON junto al XDR original. Representa enteros fuera del rango seguro de JS como cadenas decimales, bytes como base64 y mapas de claves no textuales como pares ordenados. Ante un campo desconocido conserva su XDR y marca la decodificación parcial. |
| `ContractSpecResolver.resolve(network, contractId, ledger)` · M2 | Recupera la WASM Spec correspondiente al ejecutable vigente en ese ledger cuando esté disponible; devuelve versión/hash y estado de disponibilidad. `EventDecoder` puede enriquecer nombres y tipos con esa spec, manteniendo siempre XDR y decodificación genérica como respaldo. |
| `EventIndex.queryEvents(query)` · M2 | Red, contrato, topics opcionales, rango de ledgers y cursor opaco. Devuelve eventos con ID, ledger, hash, topics y valor, además del siguiente cursor, cobertura y huecos. Misma respuesta para web y MCP. |
| `WatchlistStore` · M3 | Contrato pequeño para guardar/listar/eliminar referencias a contratos y wallets por red y propietario, sin implicar vigilancia ni alertas automáticas. El adaptador persistente determina identidad y permisos. |
| `ActivitySource.readPage(network, cursor)` · M3 | Página reanudable de actividad en ledgers cerrados, con ID, hash, ledger, resultado, participantes y roles respaldados por operaciones o eventos. |
| `WatchRule.match(activity)` · M3 | Devuelve coincidencias con dirección vigilada, tipo y motivo. Distingue cuenta origen, transferencia reconocida entrante/saliente, contrato invocado directamente y emisor de evento. |
| `AlertSink.deliver(notification)` · M3 | Recibe ID estable de notificación, destino, red, dirección, motivo, hash y ledger. Devuelve resultado de entrega para que el worker persista el intento y decida el reintento. |

## Pruebas de contrato

Usar respuestas RPC controladas para verificar el último ledger vivo, el umbral de siete días, TTL dispares, SAC, clave ausente, objetivo ya alcanzado y recorte al máximo de red. Para depuración, cubrir éxito, fallo con evidencia parcial, modo de autorización, XDR malformado y hash fuera de retención. Comparar el resultado serializable entre adaptadores sobre la misma entrada. Las pruebas de reanudación, decodificación y entrega corresponden a los [hitos posteriores](future-roadmap.md).
