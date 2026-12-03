# Core SDK · Contratos observables

Las firmas siguientes describen la interfaz prevista de TypeScript. Un cliente se crea para una red con su RPC inyectado. Cada resultado incluye `network`, origen (`ledger`, `simulation` o `history`) y ledger observado cuando el proveedor lo indica. Importes en stroops se serializan como cadenas decimales; la web formatea XLM. Los valores opcionales ausentes llevan motivo y se presentan como `Unavailable`.

## TTL y extensión · M1

| Operación | Resultado |
|---|---|
| `checkContractTtl(contractId)` | Valida el StrKey tipo contrato, lee la instancia mediante `getLedgerEntries` y resuelve el hash de su ejecutable para leer `ContractCode`. Devuelve filas `instance` y `wasm`, con estado, ledger de lectura, `liveUntilLedgerSeq`, ledgers restantes, días estimados y riesgo cuando corresponda. |
| `quoteExtendTtl(contractId, sourceAccount)` | En Testnet, simula la extensión con las claves activas que están por debajo del objetivo. Devuelve cuenta, claves, ledger de cotización, objetivo en ledgers, fee de inclusión y `minResourceFee` estimados. Desglosa renta solo si existe un desglose atribuible. Si ninguna clave califica, devuelve `already_at_target`. |
| `buildExtendTtlTx(contractId, sourceAccount)` | Relee TTL, límites y secuencia, vuelve a cotizar y devuelve la cotización efectiva junto al envelope XDR sin firmar. Ante datos insuficientes para las claves aplicables, devuelve un error accionable antes de preparar el envío. |

- El último ledger vivo es inclusivo. Para entradas activas, la distancia al último ledger vivo es `liveUntilLedgerSeq - observedLedger`. En el último ledger vivo quedan cero ledgers futuros y la entrada aún está activa. Conservar el ledger que acompañó a cada lectura.
- Convertir a días usando la cadencia media de cierre entre dos ledgers recientes de la misma red, indicando que es una estimación. Si la cadencia no está disponible, conservar los conteos en ledgers y marcar la estimación temporal como no disponible. Marcar `At risk` cuando la estimación sea de siete días o menos.
- El objetivo de renovación equivale aproximadamente a 30 días desde el ledger actual. Convertirlo a una **distancia** válida en ledgers, limitada por la configuración vigente de la red. Pasar esa distancia como `extendTo`. Poner las entradas elegibles en el footprint de solo lectura de una única `ExtendFootprintTTL`. Si falta la cadencia o el límite de red, informar que no se pudo cotizar.
- Una clave omitida por el RPC se distingue de una entrada cuyo archivado se pudo demostrar. Con instancia ausente, la clave WASM puede ser desconocida. Para Stellar Asset Contract la fila WASM indica `Not applicable`. El objetivo se aplica a las entradas pertinentes. [Lectura de entradas](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getLedgerEntries) · [Operaciones de TTL](https://github.com/stellar/stellar-protocol/blob/master/core/cap-0046-12.md)

## Depuración · M1

| Operación | Resultado |
|---|---|
| `simulateEnvelope(envelopeXdr)` | Valida base64 y envelope. M1 depura invocaciones Soroban de una operación `InvokeHostFunction`. Llama a `simulateTransaction` y devuelve `outcome`, `observedLedger`, diagnóstico, autorizaciones, llamadas observables, footprint y recursos disponibles. Identifica operaciones fuera de alcance. |
| `getTransactionByHash(hash)` | Valida los 64 dígitos hexadecimales y consulta `getTransaction` en la red elegida. Devuelve hash, estado registrado, ledger, resultado y envelope recuperado cuando esté disponible. La resimulación requiere una llamada explícita a `simulateEnvelope`. |

El diagnóstico combina código original, explicación determinista en inglés y evidencia devuelta por el RPC. Separar árboles de `SorobanAuthorizedInvocation` por credencial de las llamadas observadas en eventos diagnósticos. Distinguir autorización requerida, incluida y fallo de verificación si la evidencia lo permite. Mostrar el modo de simulación para interpretar el registro de autorizaciones.

Separar claves `readOnly` y `readWrite`. Identificar instrucciones presupuestadas como presupuesto y métricas efectivas como consumo solo si existen; exponer RAM y comisión de recursos con sus unidades. Conservar resultados parciales si se omiten métricas, auth o diagnósticos. Un HostError es un informe válido con `outcome=failed`. XDR malformado, operación no admitida, hash no disponible y RPC inaccesible son errores de consulta distintos con código estable y mensaje en inglés. [Simulación](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/simulateTransaction) · [Historial por hash](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransaction)

## Interfaces extensibles · M2 y M3

| Contrato | Datos y semántica |
|---|---|
| `EventDecoder.decode(rawEvent)` · M2 | Devuelve topics y valor JSON junto al XDR original. Representa enteros fuera del rango seguro de JS como cadenas decimales, bytes como base64 y mapas de claves no textuales como pares ordenados. Ante un campo desconocido conserva su XDR y marca la decodificación parcial. |
| `EventIndex.queryEvents(query)` · M2 | Red, contrato, topics opcionales, rango de ledgers y cursor opaco. Devuelve eventos con ID, ledger, hash, topics y valor, además del siguiente cursor, cobertura y huecos. Misma respuesta para web y MCP. |
| `ActivitySource.readPage(network, cursor)` · M3 | Página reanudable de actividad en ledgers cerrados, con ID, hash, ledger, resultado, participantes y roles respaldados por operaciones o eventos. |
| `WatchRule.match(activity)` · M3 | Devuelve coincidencias con dirección vigilada, tipo y motivo. Distingue cuenta origen, transferencia reconocida entrante/saliente, contrato invocado directamente y emisor de evento. |
| `AlertSink.deliver(notification)` · M3 | Recibe ID estable de notificación, destino, red, dirección, motivo, hash y ledger. Devuelve resultado de entrega para que el worker persista el intento y decida el reintento. |

## Pruebas de contrato

Usar respuestas RPC controladas para verificar el último ledger vivo, el umbral de siete días, TTL dispares, SAC, clave ausente, objetivo ya alcanzado y recorte al máximo de red. Para depuración, cubrir éxito, fallo con evidencia parcial, modo de autorización, XDR malformado y hash fuera de retención. Comparar el resultado serializable entre adaptadores sobre la misma entrada. Las pruebas de reanudación, decodificación y entrega corresponden a los [hitos posteriores](future-roadmap.md).
