# G2 · compatibilidad TTL/Cavos · 2026-12-04

## Resultado observado

- Stellar SDK 17.5.0 simula `extendFootprintTtl` sin `authMode` en ambas redes. [Respuesta RPC y peticiones XDR sin firmas](g2-ttl-simulation.json).
- Testnet: ledger 6081582, Contract ID `CAYPAQDKNWMHRATKU5DQ327VDHVRSIVK7UGVWT2A5SUZCUFTLUHXH2JA`, footprint WASM e instancia; `minResourceFee=673644167` stroops para `extendTo=3110399` (máximo de red menos uno).
- Mainnet: ledger 65829087, SAC XLM `CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA`, footprint de instancia; `minResourceFee=51990` stroops. SAC no tiene WASM separado.
- Las dos peticiones carecen de firmas. No se envió ninguna extensión, ni se gastó XLM Mainnet. Una simulación no acredita extensión confirmada.

## Cavos 0.7.0 instalado

El paquete de `apps/web/node_modules/@cavos/kit` declara y contiene `CavosStellar.signXdr(unsignedXdr)`, que firma un XDR externo sin enviarlo, y `create()` para activar la cuenta. `signTransaction(amount, destination)` es un builder de pago: no debe usarse como firmante XDR genérico.

`StellarRelayer` declara `getSource()` y `submit(kind, transactionXdr)`. La ruta interna de invocación Soroban firma, construye fee-bump y llama a `submit("soroban", feeBumpXdr)`. La documentación de ese gate se refiere a invocación; no se ha probado que acepte una extensión TTL. El SDK de Cavos incluye Stellar SDK 16.x, frente a 17.5.0 del core: intercambiar XDR serializado y comprobar bytes/firmas, sin asumir compatibilidad entre objetos de ambas versiones.

En la comprobación inicial no existían archivos `.env`/`.env.local` en raíz ni `apps/web`, ni app ID Cavos en el entorno del proceso. Solo se verificó presencia, sin registrar valores. El [README del proveedor](https://github.com/cavos-labs/kit#quickstart--stellar) describe reservas y fee-bump patrocinados; no demuestra la política de una app concreta para TTL.

## Configuración y modal development · continuación

El usuario aportó un app ID público de development. Se configuró en el archivo local ignorado junto a `NEXT_PUBLIC_CAVOS_ENVIRONMENT=development`; `cavos-connection.tsx` admite únicamente development/production y pasa el entorno al proveedor. No se guardan credenciales en esta evidencia.

En navegador aislado Playwright `ttl2`, `http://localhost:3000/ttl`, Testnet: `Continue without wallet` abre el diálogo real `Sign in to SOROBAN PULSE` con `Continue with Google`, `Continue with email` y Apple. Se inspeccionó visualmente y se cerró sin pulsar proveedores ni iniciar sesión. Captura: `output/playwright/g2-cavos-development-modal.png`. Abrir el diálogo no acredita autenticación, cuenta activada, firma ni patrocinio.

Paso manual pendiente: abrir la web, pulsar `Continue without wallet`, elegir `Continue with Google` o `Continue with email` y completar la autenticación con la cuenta propia del usuario. Después devolver el control para inspeccionar dirección/activación y continuar pruebas de XDR/relayer. Google y email requieren pruebas separadas. No se solicita una seed ni se introducen credenciales ajenas. Aún no se han firmado ni enviado extensiones.

## Condición de desbloqueo

Completar login Google y email con el app ID configurado, activación de cuenta nueva sin XLM, firma XDR TTL, aceptación del relayer para inclusión/recursos/renta y rechazo controlado. Requiere hash confirmado y relectura TTL por red. La comprobación Mainnet deberá respetar la confirmación de coste/red/pagador de la aplicación. Hasta completar esa evidencia, G2 no habilita M1-03; su estado operativo se mantiene en `state.md`.

## Reproducción

```powershell
node scripts/probe-ttl-compatibility.mjs
```

Es una consulta/simulación sin firma ni envío. Guarda evidencia pública y no guarda endpoints configurados. Los proveedores pueden limitar consultas; el script reintenta HTTP 429 de forma acotada.

## Fixture M1-02

Se creó una SAC desechable Testnet con cuenta efímera y faucet, sin persistir seed ni usar cuentas del usuario. Su TTL inicial observado es menor de siete días. [ID, hash, ledger y lectura](testnet-ttl-example.json).

```powershell
node scripts/create-testnet-ttl-example.mjs --create
```

Este segundo comando **sí crea una cuenta/contrato Testnet nuevo**; la red se fija en código y se comprueba su passphrase. La fixture existente puede leerse por su ID sin repetir la creación. Tras expirar o extenderse deja de demostrar riesgo; consultar siempre el ledger actual.
