# M1-10 · depurar XDR/hash por MCP

Verificado el 2026-12-04, America/Costa_Rica, con SDK MCP 1.32.2 y Stellar SDK 17.5.0. Superficie exclusiva: adaptador MCP, sus pruebas, instrucciones y probes. No se modificaron core, backend HTTP ni frontend. No se enviaron transacciones ni se utilizaron claves privadas.

## Contrato entregado

- `debug_soroban_xdr` se anuncia junto a `check_contract_ttl` por stdio. El input Zod estricto requiere `network`, `kind` (`xdr`/`hash`) y `value`; `authMode` es opcional solo para XDR y acepta `enforce` por defecto, `record` o `record_allow_nonroot`. Hash con `authMode` se rechaza antes del handler, sin fingir una resimulación. Los modos record explican que descubrir requisitos no verifica firmas.
- `kind=xdr` llama al core `simulateEnvelope`; `kind=hash` llama únicamente a `getTransactionByHash`. La factory recibe los métodos RPC necesarios y conserva la interpretación en core. Una consulta histórica no dispara ni programa simulaciones; el cliente puede solicitar otra llamada XDR explícita con el envelope recuperado.
- `structuredContent` es el `DebugReport` serializable completo, sin envoltorio ni normalización adicional. El esquema de salida enumera todos sus campos: diagnóstico/acción/evidencia, origen/ledger/modo, auth G/C recursiva y `validationEvidence.nonceEntryXdr`, llamadas y argumentos JSON, footprint y bytes, métricas/unidades/significado/ausencia, campos de compatibilidad, historial y restauración opcionales. No se pierden enteros grandes ni mapas de claves complejas.
- El texto inglés usa el origen, modo y ledger del informe y conserva su explicación/acción. `outcome=failed` de simulación o historial es un informe válido con objeto estructurado, separado de `isError=true` para entradas o consultas fallidas.
- Los errores del core conservan `invalid_xdr`, `invalid_hash`, `operation_not_supported`, `invalid_auth_mode`, `transaction_unavailable` y `rpc_unavailable`; configuración faltante conserva `rpc_not_configured`. Siguen el contrato de M1-09: JSON en `content`, sin contenido estructurado incompatible con el esquema de éxito del SDK 1.32.2. La ausencia de hash incluye red/hash/rango retenido seguros. No se publican endpoints ni excepciones brutas del proveedor; diagnósticos solo por stderr.

## Pruebas de aceptación

```powershell
npm test -w @pulse/mcp-server
npm run typecheck -w @pulse/mcp-server
npx eslint apps/mcp-server/src apps/mcp-server/test
npx prettier --check apps/mcp-server scripts/probe-mcp-debug.mjs scripts/probe-mcp-ttl.mjs
git diff --check
```

Resultado: **37/37 pruebas MCP**, 14 de TTL preservadas y 23 de depuración nuevas. El comando focal compila core y MCP antes de ejecutar. La suite está integrada en `npm test` raíz, después de las pruebas core; la verificación conjunta final queda coordinada por el agente principal.

Los clientes oficiales `Client` y `StdioClientTransport` arrancan procesos Node, negocian, descubren los esquemas y llaman a la herramienta. La matriz por Testnet/Mainnet compara el informe íntegro con la serialización JSON del core usada por backend: éxito completo; auth G y C validada por nonce específico; firma faltante; presupuesto; almacenamiento; fallo parcial con secuencia sin profundidad inventada; restauración; historial exitoso/fallido; y ambos modos record sin firmas validadas. Se observan árbol de llamadas con argumentos complejos, nonce XDR, fees exactos mayores que el entero seguro, métricas presupuestadas y ausencias null. Los fixtures históricos fallan si se intenta simular.

Las pruebas adicionales distinguen red/kind/modo/campos extra/entrada demasiado grande, hash con modo, XDR/hash malformados, operación no admitida, record con auth adjunta, hash no retenido con rango y RPC inaccesible. Una excepción con marcador de credencial no aparece en respuesta ni stderr. Los clientes no registran errores de protocolo y la comprobación existente de stdout bruto sigue pasando con las dos herramientas anunciadas.

Estos casos firmados, anidados, de presupuesto/almacenamiento y restauración son respuestas RPC controladas; no se presentan como transacciones reales.

## Probe real de solo lectura

```powershell
npm run build -w @pulse/core
npm run build -w @pulse/mcp-server
node scripts/probe-mcp-debug.mjs
```

El probe inicia el entrypoint construido de producción y el cliente oficial, con los RPC públicos de Testnet/Mainnet explícitos al crear el proceso. No carga `.env.local` ni hereda endpoints privados. Captura íntegra con esquemas, entradas, respuestas y timestamp UTC en [m1-10-mcp-live.json](m1-10-mcp-live.json).

| Red | Casos | Ledger/contexto | Resultado observado |
|---|---|---|---|
| Testnet | `name` enforce, `transfer` sin auth enforce, `approve` record y record_allow_nonroot | 6085231 · simulation | Éxito, informe failed/auth, y descubrimiento G sin firmas validadas en ambos modos record. |
| Mainnet | Mismos cuatro casos | 65832733–65832734 · simulation | Mismos resultados; red, modo y ledger conservados. |
| Ambas | Hash cero no encontrado | Rango retenido en error | `isError=true`, `transaction_unavailable`; explicación y alternativa XDR. |
| Testnet | Hash retenido `db8e873f…55fefe` | 6081603 · history | Informe histórico, `authMode=null`, resultado y envelope conservados, sin resimulación. |

**11 comprobaciones reales correctas**. Stderr conserva los dos errores esperados de historial ausente y cuatro respuestas `rpc_unavailable` transitorias de Mainnet, resueltas por los reintentos del probe; no hay errores de protocolo. La lectura real no acredita los casos complejos de fixtures ni ejecución en IDE. Instalación/configuración separada para Claude Desktop y Cursor está en [README MCP](../../apps/mcp-server/README.md); versiones y aceptación reales siguen pendientes bajo G9, que continúa bloqueando G3. La actualización web de `/mcp` corresponde a M1-17.
