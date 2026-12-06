# Referencia Cavos para Soroban Pulse

Fuente oficial completa: https://docs.cavos.xyz/llms-full.txt

Copia íntegra descargada el 2026-12-05: [cavos-llms-full.txt](cavos-llms-full.txt) (311989 bytes; SHA-256 `07482A07147CEDDDB302FC7A1FC7DA56656CCEDD32D96B5132BAEACFE0FCF41F`).

Consultada en navegador el 2026-12-05. Este archivo es un índice de las decisiones útiles para el proyecto; ante cambios del proveedor, releer la fuente vigente y comprobar la versión fijada de `@cavos/kit`.

## OAuth Google y Apple

- `redirect_uri is not registered for this app` es un rechazo de la lista de retorno de la app Cavos. Revisar **Dashboard → App → Settings → Callback URLs**, no solo los orígenes del vault. La URL enviada debe coincidir exactamente en esquema, host, puerto y ruta; no usar comodines. Una lista vacía rechaza OAuth.
- Pulse observó `http://localhost:3000/mcp` desde `/mcp` y `http://localhost:3000/` desde `/`. Registrar ambas URLs completas en **Settings** de la app que corresponde al `appId`; Cavos documenta que Callback URLs y Allowed web origins son por app, no por entorno. La barra de la raíz forma parte de la URL que envió el SDK. Añadir otras rutas o dominios de preview solo cuando se usen. El correo funciona según el usuario, mientras Google y Apple siguen fallando hasta repetir la prueba.
- Captura del usuario del 2026-12-05: la primera Callback URL visible es `http://localhost:3000` (sin la `/` que envía OAuth desde `/`); Allowed web origins contiene rutas como `/watchlist`, `/events` y `/mcp`. Corregir la primera a `http://localhost:3000/`, guardar y dejar en Allowed web origins solo `http://localhost:3000` para el host local. Conservar otros orígenes reales si se usan. La captura no muestra la lista completa ni confirma que los cambios se hayan guardado.
- El callback debe volver a la misma pestaña y origen que inició el login; el SDK guarda una prueba de un solo uso en `sessionStorage`. Una URL de login vieja no se reutiliza.
- La lista **Callback URLs** para OAuth y los **allowed web origins** para el vault son controles distintos. Un error del vault requiere revisar el origen, por ejemplo `http://localhost:3000`.

## Stellar, firma y patrocinio

- `@cavos/kit` y `@cavos/reserve` son productos distintos. Pulse usa `@cavos/kit`; Reserve solo cubre operaciones Stellar clásicas y no es una vía para `ExtendFootprintTTLOp`.
- Una dirección `G…` puede existir como derivación sin cuenta on-chain. `undeployed` permite `create()`; `ready` indica cuenta existente y firmante disponible; `needs-device-approval` requiere recuperación del dispositivo. La activación patrocinada debe comprobarse on-chain.
- `wallet.signXdr(unsignedXdr)` firma un envelope externo sin enviarlo. La aceptación de un `ExtendFootprintTTLOp` por el relayer no se deduce de que Cavos documente invocaciones Soroban; requiere prueba real por red.
- El relayer de Stellar puede patrocinar inclusión y reservas. En Mainnet usa gas prepago de la organización y puede responder `402 insufficient_gas`; una operación no elegible puede devolver `400` con motivo. No afirmar gasless TTL hasta registrar aceptación y hash confirmado.
- El vault puede pedir aprobación explícita o bloquear una operación según la política de la app. Una firma, un envío y una confirmación on-chain son evidencias distintas.

## Fuente y uso futuro

Secciones para releer: [Authentication](https://docs.cavos.xyz/docs/auth), [Troubleshooting](https://docs.cavos.xyz/docs/troubleshooting), [Stellar](https://docs.cavos.xyz/docs/stellar) y [Vault](https://docs.cavos.xyz/docs/vault). La copia local permite consultar el texto descargado; el enlace oficial sirve para verificar cambios posteriores.
