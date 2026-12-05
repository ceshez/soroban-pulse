# M1-07 · depuración XDR/hash · backend

Verificado el **2026-12-04, America/Costa_Rica**, con `@stellar/stellar-sdk` **17.5.0**. Las capturas JSON conservan sus timestamps UTC originales. Superficie: `packages/core` y `/api/inspect`; no se modificó el frontend. No se enviaron transacciones ni se utilizaron claves privadas.

## Contrato entregado

- `simulateEnvelope(network, rpc, xdr, { authMode? })`: una operación `InvokeHostFunction`; modo explícito `enforce` por defecto, o `record`/`record_allow_nonroot` sin auth adjunta. XDR inválido, operación no admitida y modo incompatible fallan antes de llamar al RPC. `HostError` es un informe válido con `outcome=failed`, no un error HTTP de consulta.
- `getTransactionByHash(network, rpc, hash)`: hash hexadecimal de 64 caracteres, resultado histórico con `origin=history`, ledger registrado, envelope y resultado XDR recuperados. No ejecuta ni programa resimulación. Hash no retenido: `transaction_unavailable`; transporte: `rpc_unavailable`.
- Diagnóstico determinista: código original, explicación y acción en inglés; diferencia auth, presupuesto, almacenamiento, host y desconocido. Los eventos host con topic `error`/`ScError` refinan un resultado genérico. Los logs y argumentos de llamadas no se usan como diagnóstico de fallo. Almacenamiento separa evidencia de acceso fuera del footprint, valor ausente y archivado; `MissingValue` no demuestra archivado.
- `authorizations.entries`: árbol `SorobanAuthorizedInvocation` por credencial G/C, función y argumentos, XDR y `signed`/`missing_signature`/`unavailable`, con alcance y evidencia. `record` nunca acredita firmas. El éxito global y los bytes adjuntos tampoco validan auth extra no utilizada. `signed` exige éxito enforce/histórico y creación del nonce específico address+nonce en `stateChanges`/meta; la entrada creada se conserva como `validationEvidence.nonceEntryXdr`. Credenciales duplicadas ambiguas quedan sin validar. En C se explica validación por el contrato; no se presupone Ed25519. La fuente y las firmas del envelope se describen separadamente. Credenciales delegadas se conservan con estado no validado cuando no hay evidencia por nodo.
- `calls`: nodos desde los eventos host `fn_call`/`fn_return`, con contrato, función, argumentos decodificados, XDR y orden. Solo se asigna padre cuando coincide el caller observado y la pila; un stream parcial se presenta como secuencia. Un árbol auth no sustituye la ejecución. Mapas ScVal usan pares ordenados, bytes base64 y enteros grandes cadenas.
- `footprint`: readOnly/readWrite con XDR, JSON y bytes por clave, conteo y suma serializada; la nota especifica que no es tamaño de entrada ni peso de renta. En ausencia de datos, conteo y bytes son null, con motivo.
- `resources`: instrucciones e IO son **presupuesto**, no consumo; CPU efectiva/RAM ausentes llevan null y motivo. Fees de inclusión/recurso/total distinguen presupuesto/estimación en stroops como cadenas decimales exactas. No se generan porcentajes sin consumo/límite comparable. El historial no presenta una estimación de recurso como coste efectivo.
- Un `restorePreamble` conserva el éxito de simulación y el error original null; se informa la condición de restauración y que la ejecución se hizo como si las entradas estuvieran restauradas. No se inventa un HostError ni se prepara una operación de restauración.
- Compatibilidad: se mantienen `explanation`, `authorization`, `diagnosticEvents`, `transactionData`, `minResourceFee`, `envelope` y `envelopeXdr` de UI-02.

## API HTTP

`POST /api/inspect` acepta `{ network, action, value, authMode? }`. Acciones: `decode`, `encode`, `simulate`, `history`. `GET /api/inspect?network=testnet|mainnet&hash=...` consulta historial. Los informes se devuelven sin transformar bajo `{ result }` y con `Cache-Control: no-store`. Errores estables en inglés: 400 entrada/modo, 404 hash no encontrado, 502 RPC no disponible y 503 RPC no configurado. El cuerpo se limita y se valida como objeto JSON.

## Pruebas reproducibles

Desde la raíz, usando `C:/Program Files/nodejs/npm.cmd` si el shim del usuario falla:

```powershell
npm test
npm run lint
npm run typecheck
npx tsc --noEmit --module NodeNext --moduleResolution NodeNext --allowImportingTsExtensions --target ES2022 --skipLibCheck --strict packages/core/test/debug-report.test.ts
npx prettier --check packages/core/src/debug.ts packages/core/test/debug-report.test.ts packages/core/src/index.ts apps/web/app/api/inspect/route.ts scripts/probe-debug-report.mjs
```

Resultado: **35/35 pruebas**, incluidas 15 nuevas de aceptación en `packages/core/test/debug-report.test.ts`; typecheck, lint y formato pasan. Las pruebas cubren éxito, auth G/C registrada/faltante/validada, credencial extra no usada, nonce de otro address/valor, nonce registrado, credenciales duplicadas, fuente separada, llamadas anidadas y secuencia parcial, ScVal complejo, presupuesto/almacenamiento/HostError/desconocido, preámbulo de restauración, errores de entrada, hash ausente, historial y RPC caído. Las firmas G/C aceptadas, los errores de presupuesto/almacenamiento y la llamada anidada se verifican mediante respuestas RPC controladas; no se presentan como transacciones reales.

## Probe real por ambas redes

Con `npm run dev` atendiendo `http://localhost:3000` y los endpoints configurados:

```powershell
npm run build -w @pulse/core
node scripts/probe-debug-report.mjs
```

Resultado **12 comprobaciones HTTP correctas**. Captura completa con entradas y respuestas en [m1-07-debug-live.json](m1-07-debug-live.json). El script solo consulta/simula y reintenta límites transitorios del proveedor.

| Red | Caso | Ledger | Resultado |
|---|---|---:|---|
| Testnet | SAC nativo `name`, enforce | 6085040 | HTTP 200, success; 1 llamada observable, 1 clave footprint; presupuesto CPU 117295 instrucciones |
| Testnet | SAC `transfer` sin auth, enforce | 6085040 | HTTP 200, failed, categoría auth; footprint/recursos ausentes explicados |
| Testnet | SAC `approve`, record | 6085040 | HTTP 200, success; G con `sorobanCredentialsAddressV2`, `missing_signature`; 4 claves; ninguna firma validada |
| Mainnet | SAC nativo `name`, enforce | 65832542 | HTTP 200, success; 1 llamada observable, 1 clave footprint |
| Mainnet | SAC `transfer` sin auth, enforce | 65832542 | HTTP 200, failed, categoría auth |
| Mainnet | SAC `approve`, record | 65832543 | HTTP 200, success; G/V2 `missing_signature`; 4 claves; ninguna firma validada |
| Ambas | Hash cero no encontrado | rango incluido en respuesta | HTTP 404, `transaction_unavailable` |
| Testnet | Hash retenido `db8e873f5df827bd507c4a353e65ff78e5be814519d15c1162bdc2081c55fefe` | 6081603 | HTTP 200, success, `origin=history`, resultado y envelope recuperados; no resimulado |
| Ambas | XDR/hash/modo inválidos | — | HTTP 400 con códigos de entrada diferenciados |

La evidencia cierra el backend de M1-07. No acredita UI M1-08, transporte MCP, firmas de proveedores, gasless ni aceptación integral G3.

## Fuentes primarias y SDK exacto

- [simulateTransaction](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/simulateTransaction): modos, auth sin validar en record, eventos parciales, resource fee y preámbulo de restauración.
- [getTransaction](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransaction): historial retenido, ledger y XDR; diagnóstico opcional según proveedor.
- [Host auth v25.0.1](https://github.com/stellar/rs-soroban-env/blob/v25.0.1/soroban-env-host/src/auth.rs): `maybe_authorize_invocation` autentica de forma perezosa y después consume nonce; `consume_nonce` crea la entrada temporal por dirección. El éxito global por sí solo no verifica toda auth adjunta.
- [Eventos host v25.0.1](https://github.com/stellar/rs-soroban-env/blob/v25.0.1/soroban-env-host/src/events/diagnostic.rs): formato `fn_call`, caller, `fn_return` y topics de error.
- Tipos y parsers instalados: `node_modules/@stellar/stellar-sdk/lib/esm/rpc/api.d.ts`, `parsers.js` y `xdr/generated/*`, versión 17.5.0; `stateChanges`, auth V2 y meta v3/v4 conservadas. Las fuentes consultadas guían la interpretación; los fixtures y el probe verifican la versión instalada.
