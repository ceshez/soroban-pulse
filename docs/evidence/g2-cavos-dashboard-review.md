# G2 · revisión del dashboard Cavos · 2026-12-07

Revisión de solo lectura de la app `086b89df-0c00-487b-ba3e-0be3ccfedcd9`, solicitada por el usuario. G2 permanece bloqueada; esta revisión no acredita firma, envío ni patrocinio nuevo.

## Observaciones reproducibles

Abrir [la app](https://cavos.xyz/dashboard/apps/086b89df-0c00-487b-ba3e-0be3ccfedcd9) con la sesión del propietario y recorrer las siguientes páginas:

| Página | Resultado observado |
|---|---|
| Overview | Tres wallets, actividad `stellar-testnet`, un rechazo `not_eligible`. Integration health: 5/6; el único check en Review es Authentication email templates. |
| Activity | `relay.rejected`, Failed, `stellar-testnet`, request `req_1796529284808_hth14`. La UI muestra 5/12/2026 9:54:45 p.m. sin zona; no se convierte esa hora a CST. Existe un `relay.submitted` anterior, pero la UI no vincula ese evento con un hash TTL confirmado. |
| Settings | Callback URLs exactas para `/`, `/ttl`, `/debugger`, `/xdr`, `/watchlist`, `/events` y `/mcp` tanto en `http://localhost:3000` como en `https://soroban-pulse.vercel.app`. Allowed web origins contiene esos dos orígenes sin rutas. |
| Environments | Production y Development activos. La página declara que los App IDs existentes resuelven Production por compatibilidad. No se modificó identidad, proveedor ni recuperación. |
| Gas → Stellar | Disponible, bloqueado, depositado y retirable: 0 XLM; sin depósitos. |
| Programs | Solo permite configurar programas de Solana; no expone una allowlist Stellar TTL. |
| Approvals | Over the limit: Ask the user. Esta política controla la firma del vault; no concede patrocinio del relayer. |
| Emails → Verification | Plantilla personalizada con `verification_url` presente; la página indica que las plantillas vacías usan las predeterminadas. No se diagnosticó un fallo de entrega ni se enviaron correos de prueba. El aviso de templates no explica por sí solo el rechazo TTL. |

No se guardaron cambios de dashboard, depositaron fondos, activaron cuentas ni solicitaron firmas/envíos. No hay un ajuste TTL visible en las páginas inspeccionadas que permita dar por resuelto el rechazo.

## Documentación vigente y SDK fijado

Se descargó de nuevo [llms-full.txt](https://docs.cavos.xyz/llms-full.txt) el 2026-12-07. Su SHA-256 sigue siendo `07482A07147CEDDDB302FC7A1FC7DA56656CCEDD32D96B5132BAEACFE0FCF41F`, idéntico a [la copia local](../references/cavos-llms-full.txt).

La sección [Stellar · Limits and errors](https://docs.cavos.xyz/docs/stellar#limits-and-errors) distingue patrocinio Testnet gratuito de gas Mainnet prepago. El agotamiento de gas Mainnet produce `402 insufficient_gas`; una transacción no elegible produce `400`. Por ello el saldo 0 XLM no explica el `400 not_eligible` de Testnet. Para Mainnet habrá que financiar gas de la organización cuando exista una ruta TTL confirmada y el usuario autorice el depósito; no se conoce aún un importe necesario.

`apps/web/package.json`, lockfile y paquete instalado fijan `@cavos/kit` 0.7.0. En `apps/web/node_modules/@cavos/kit/dist/CavosStellar-DfjOddoM.d.ts`, `StellarRelayKind` admite `create`, `fee-bump`, `sponsored-data`, `trustline`, `soroban`. Su comentario describe `soroban` como invocación de contrato y `fee-bump` como pago. No hay un tipo TTL documentado. Esto y el rechazo observado requieren aclaración del proveedor; no demuestran que otro valor de `kind` acepte la extensión.

El diagnóstico local usa `StellarRelayer.submit("soroban", feeBumpXdr)` en `apps/web/app/g2-probe-panel.tsx`. La prueba pagada Varial confirmó que la operación podía ejecutarse en Testnet, pero no prueba que Cavos la admita. No se cambió de `kind` ni se regeneró el envío rechazado.

## Siguiente acción y criterio de desbloqueo

1. El usuario remite [la consulta preparada](g2-cavos-support-request.md) a Cavos, incluyendo el request ID del dashboard, y obtiene la ruta soportada para `ExtendFootprintTTL`, redes, formato del envelope y política. El agente no ha enviado mensajes a terceros.
2. Solo tras una respuesta que habilite el intento, preparar una transacción vigente en localhost `/ttl`, red Testnet. El usuario revisa cuenta, contrato, TTL previo, coste máximo y pagador Cavos; firma y solicita patrocinio manualmente. Coste esperado del usuario: 0 XLM si el patrocinio es aceptado. No reutilizar la extensión Varial ya confirmada.
3. Compartir únicamente resultado/error, request ID, hash/red y TTL anterior/posterior; nunca credenciales, seed phrases ni códigos. Verificar por RPC hash confirmado y relectura. Si la respuesta del proveedor no admite TTL, G2 permanece bloqueada y cualquier cambio de alcance necesita una decisión explícita.
4. Mainnet requiere una preparación y presupuesto nuevos, saldo gas de la organización y confirmación manual de coste/pagador. Esta revisión no autoriza ni ejecuta un depósito o envío Mainnet. G2 exige además el resto de su matriz Google/email, cuenta nueva y ambas redes.

M1-03/G8 y sus dependientes conservan sus bloqueadores. G9 y M1-18 mantienen sus pruebas manuales pendientes en Cursor y Claude Desktop.

## Verificación antes de publicar en main

El usuario autorizó expresamente la publicación en `main`. La rama de revisión parte de `origin/main` (`9880002`), que ya incluía la implementación MCP remota; no hay código de producto nuevo de renovación en esta entrega. Se incorporan la revisión Cavos, correcciones documentales previas, evidencia MCP aportada y el aviso pendiente de disponibilidad TTL. Dos PNG preexistentes sin seguimiento se conservan localmente fuera del commit.

Con `C:\Program Files\nodejs\npm.cmd`: `run build`, `run typecheck`, `run lint`, `run format:check` y `test` pasaron el 2026-12-07; 35 pruebas core y 39 MCP, sin fallos. `git diff --check` pasó. Las suites usan RPC controlado y prueban transporte local; no sustituyen las pruebas manuales de clientes ni patrocinio real.

## Publicación comprobada

Commit [f22865c](https://github.com/ceshez/soroban-pulse/commit/f22865c320338714e7696b2e8891fb3ad964107b) publicado en `main` mediante push normal; `git ls-remote origin refs/heads/main` coincidió con el SHA local. Vercel reportó `success` para el [despliegue](https://vercel.com/carlossanchezher10-gmailcoms-projects/soroban-pulse/FwBeyTMjMi4fWK8hmndmsjFMH6Cy).

En `https://soroban-pulse.vercel.app/ttl`, Recorded expiry conservó su etiqueta de grabación y mostró el aviso `TTL extension is not available yet.` El botón Cavos abrió el modal real con Google, Apple y email; se cerró sin login. Esto acredita publicación y apertura del modal, no aceptación de autenticación/firma/patrocinio. Los enlaces locales de los once documentos revisados resolvieron sin archivos ausentes.
